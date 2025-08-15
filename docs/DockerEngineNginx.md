# Using Docker Engine On External Network

In order to use this benchmark with a docker engine on an external network,
this benchmark supports accessing the docker engine with nginx as a reverse proxy
using username and password credentials with optional support for ssl/tls encryption
This needs to be extended further, since this is just the documentation
accessing the docker engine with an actual domain name. Doing the same for the local network
is a little different if there is no domain name. let's encrypt only allows
certifications with an existing domain name and not just an IP address (obv).

---

## 1. Install and Configure Nginx on Your Docker Host

1. **Install Nginx** (e.g., `apt-get install nginx` on Debian/Ubuntu).
2. **Obtain a Let’s Encrypt certificate** (e.g., using `certbot`).  
   For instance:
   ```bash
   sudo certbot certonly --nginx -d docker.example.com
   ```
   This should place certificates under `/etc/letsencrypt/live/docker.example.com/`.

3. **Create an Nginx password file** using `htpasswd`:
   ```bash
   sudo apt-get install apache2-utils  # if not installed
   sudo htpasswd -c /etc/nginx/.htpasswd mydockeruser
   ```
   It will prompt you for a password. This is the same username/password you have to supply in the UI doing the Config for the Docker Engine.

4. **Configure Nginx**. For example, create or edit `/etc/nginx/sites-available/docker-proxy.conf`:

   ```nginx
   server {
       listen 443 ssl;                     # SSL listener
       server_name docker.example.com;     # Your domain

       # Let’s Encrypt SSL certs
       ssl_certificate /etc/letsencrypt/live/docker.example.com/fullchain.pem;
       ssl_certificate_key /etc/letsencrypt/live/docker.example.com/privkey.pem;

       # Enable Basic Auth
       auth_basic "Restricted Docker Access";
       auth_basic_user_file /etc/nginx/.htpasswd;

       location / {
           # Proxy to Docker's local TCP port. For example, 127.0.0.1:2375
           # (make sure Docker is bound to that port)
           proxy_pass http://127.0.0.1:2375/;

           proxy_http_version 1.1;
           proxy_set_header Connection "";
       }
   }
   ```

   You can also keep Docker using its default Unix socket and do:
   ```nginx
   location / {
       proxy_pass http://unix:/var/run/docker.sock:;
       proxy_http_version 1.1;
       proxy_set_header Connection "";
   }
   ```
   …depending on how you prefer to proxy.

5. **Enable the config** and **reload Nginx**:
   ```bash
   sudo ln -s /etc/nginx/sites-available/docker-proxy.conf /etc/nginx/sites-enabled/
   sudo nginx -t
   sudo systemctl reload nginx
   ```

At this point:
- Nginx listens at `https://docker.example.com`
- Requires Basic Auth with the credentials stored in `/etc/nginx/.htpasswd`
- Proxies requests to the Docker daemon on `127.0.0.1:2375` (or via Unix socket).

---

## 2. Bind Docker to `127.0.0.1:2375`

By default Docker listens on the Unix socket only. You can either:
- **Option A**: Use `tcp://127.0.0.1:2375` (no TLS), since Nginx is your secure wrapper.
- **Option B**: Use the Unix socket and let Nginx proxy that.

If you want **Option A** (TCP 2375 on localhost):
1. Edit (or create) `/etc/docker/daemon.json`:
   ```json
   {
     "hosts": [
       "unix:///var/run/docker.sock",
       "tcp://127.0.0.1:2375"
     ]
   }
   ```
2. Restart Docker:
   ```bash
   sudo systemctl restart docker
   ```

