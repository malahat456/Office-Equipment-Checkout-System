# Start from a small Linux image that already has Python.
FROM python:3.13-slim

# Show Django's output (such as password reset links) immediately.
ENV PYTHONUNBUFFERED=1

WORKDIR /app

# Install packages before copying the code, so Docker can reuse this step
# when only the code has changed.
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY . .

EXPOSE 8000

# Prepare the database, then start the local demo server.
CMD ["sh", "-c", "python manage.py migrate && exec python manage.py runserver 0.0.0.0:8000 --noreload"]
