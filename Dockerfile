# Menggunakan image Nginx ringan
FROM nginx:alpine

# Hapus file bawaan nginx
RUN rm -rf /usr/share/nginx/html/*

# Salin seluruh project ke folder web nginx
COPY . /usr/share/nginx/html

# Port aplikasi
EXPOSE 80

# Jalankan nginx
CMD ["nginx", "-g", "daemon off;"]