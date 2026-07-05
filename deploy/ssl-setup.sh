#!/bin/bash
# ConnectCall SSL setup with Let's Encrypt
# Usage: sudo ./ssl-setup.sh connectcall.yourdomain.com

set -e

DOMAIN="${1:?Usage: $0 <domain>}"

echo "Installing certbot if needed..."
apt-get update -qq
apt-get install -y certbot python3-certbot-nginx

echo "Obtaining SSL certificate for $DOMAIN..."
certbot --nginx -d "$DOMAIN" --non-interactive --agree-tos -m admin@"$DOMAIN"

echo "Setting up auto-renewal..."
systemctl enable certbot.timer
systemctl start certbot.timer

echo "Reloading Nginx..."
nginx -t && systemctl reload nginx

echo "SSL configured for https://$DOMAIN"
