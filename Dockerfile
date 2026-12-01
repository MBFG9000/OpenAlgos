# OpenAlgos: API + player in one container.
#   docker build -t openalgos .
#   docker run -p 8000:8000 openalgos      ->  http://localhost:8000/player/
FROM python:3.12-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1

WORKDIR /app

COPY backend/requirements.txt backend/requirements.txt
RUN pip install --no-cache-dir -r backend/requirements.txt

COPY . .

# Fail the build if a lesson is broken
RUN python scripts/validate.py

RUN useradd --create-home openalgos
USER openalgos

EXPOSE 8000
CMD ["uvicorn", "backend.main:app", "--host", "0.0.0.0", "--port", "8000"]
