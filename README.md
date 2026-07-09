# File Upload Service

Upload files from the browser, store them in **AWS S3**, list and download them
with time-limited links. The API runs on **Node.js + Express** (deployed to an
**EC2** instance over **SSH**); the React UI deploys to **Vercel**.

```
file-upload-service/
├── server/   # Express API → S3 (runs on EC2)
└── client/   # React + Vite UI (deploys to Vercel)
```

## How it works

1. The browser sends a file to `POST /api/files` as multipart form data.
2. Express receives it in memory (`multer`) and streams it up to your S3 bucket.
3. The bucket stays **private**. To download, the client asks the API for a
   short-lived **presigned URL**, then fetches the file straight from S3.

Keeping the bucket private and handing out presigned URLs is the important
security idea here: nothing is publicly listable, and each download link expires.

---

## Part 1 — Run it locally

### 1a. Create an S3 bucket

- Create a bucket in your region (e.g. `us-east-1`). Pick a globally-unique name.
- Leave **Block all public access ON**. We never make objects public.

### 1b. Create an IAM user for local dev

Create an IAM user with programmatic access and attach a policy scoped to just
this bucket (replace `YOUR_BUCKET`):

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": ["s3:PutObject", "s3:GetObject", "s3:DeleteObject"],
      "Resource": "arn:aws:s3:::YOUR_BUCKET/*"
    },
    {
      "Effect": "Allow",
      "Action": ["s3:ListBucket"],
      "Resource": "arn:aws:s3:::YOUR_BUCKET"
    }
  ]
}
```

Save the access key ID and secret — you'll put them in `.env` for local dev only.

### 1c. Start the server

```bash
cd server
cp .env.example .env       # fill in AWS_REGION, S3_BUCKET, and the keys
npm install
npm run dev                # http://localhost:4000
```

Check it: `curl http://localhost:4000/health` → `{"status":"ok"}`

### 1d. Start the client

```bash
cd client
npm install
npm run dev                # http://localhost:5173
```

Vite proxies `/api` to the server, so there's no CORS setup in dev. Drop a file
on the page and it should land in your bucket.

---

## Part 2 — Deploy the API to EC2

### 2a. Launch an instance

- Launch an **Amazon Linux 2023** (or Ubuntu) `t3.micro` instance.
- Create/download a key pair (`.pem`) — that's your SSH key.
- Security group inbound rules: allow **SSH (22)** from your IP, and **your app
  port** (e.g. 4000) — or 80/443 if you put a reverse proxy in front.

### 2b. Give the instance S3 access with an IAM role (no keys on the box)

Instead of copying access keys onto the server, create an **IAM role** with the
same policy as above and attach it to the EC2 instance. The AWS SDK picks up the
role's temporary credentials automatically, so on EC2 you leave
`AWS_ACCESS_KEY_ID` / `AWS_SECRET_ACCESS_KEY` **blank** in `.env`. This is the
safer, standard pattern — leaked long-lived keys are a common cause of breaches.

### 2c. Prepare the instance (one time)

SSH in and install Node + pm2:

```bash
ssh -i ~/keys/mykey.pem ec2-user@YOUR_EC2_IP

# on the instance:
curl -fsSL https://rpm.nodesource.com/setup_20.x | sudo bash -
sudo yum install -y nodejs        # (Ubuntu: sudo apt-get install -y nodejs)
sudo npm install -g pm2
```

Create the server `.env` on the instance (set `S3_BUCKET`, `AWS_REGION`,
`CORS_ORIGIN` = your Vercel URL; leave the AWS keys blank).

### 2d. Deploy from your laptop

A helper script copies the code, installs prod deps, and (re)starts pm2:

```bash
cd server
EC2_HOST=ec2-user@YOUR_EC2_IP KEY=~/keys/mykey.pem ./deploy/deploy.sh
```

Make pm2 restart the app on reboot:

```bash
ssh -i ~/keys/mykey.pem ec2-user@YOUR_EC2_IP "pm2 startup && pm2 save"
```

Now `http://YOUR_EC2_IP:4000/health` should return ok. For production you'd
normally add Nginx + HTTPS in front of port 4000, but the app runs without it.

---

## Part 3 — Deploy the client to Vercel

1. Push this repo to GitHub and import it in Vercel.
2. Set the project **root directory** to `client`.
3. Framework preset: **Vite**. Build command `npm run build`, output `dist`.
4. Add an environment variable:
   `VITE_API_URL = http://YOUR_EC2_IP:4000` (or your HTTPS domain).
5. Deploy. Vercel gives you a URL like `https://your-app.vercel.app`.

### Wire up CORS

Set `CORS_ORIGIN` in the server's `.env` on EC2 to your Vercel URL (comma-separate
multiple origins), then restart: `pm2 reload file-upload-api`. Without this the
browser blocks the cross-origin requests.

> Note: browsers require HTTPS pages to call HTTPS APIs. A Vercel (HTTPS) site
> calling a plain-HTTP EC2 IP will be blocked as mixed content — put HTTPS in
> front of the API (Nginx + a domain + a certificate) for a real deployment.

---

## API reference

Base: `/api/files`

| Method | Path             | Description                              |
| ------ | ---------------- | ---------------------------------------- |
| GET    | `/files`         | List uploaded files                      |
| POST   | `/files`         | Upload a file (form field `file`)        |
| GET    | `/files/:key/url`| Get a presigned download URL             |
| DELETE | `/files/:key`    | Delete a file                            |

`:key` is the full S3 key (e.g. `uploads/uuid__name.png`), URL-encoded.

Upload example:

```bash
curl -X POST http://localhost:4000/api/files \
  -F "file=@/path/to/photo.jpg"
```

Responses use `{ "data": ... }`; errors use `{ "error": "..." }`. Notable codes:
`201` created, `413` file too large, `404` not found, `500` storage misconfigured.

## Notes / assumptions

The bucket stays private and file metadata is read from S3 itself (no database),
which keeps the stack matched to the brief. There's no auth — anyone who can reach
the API can upload and delete. For anything real, add authentication, restrict
allowed file types, and put HTTPS in front of the API. Uploads currently pass
through the server; for very large files the next step is presigned **upload**
URLs so the browser sends bytes straight to S3.
