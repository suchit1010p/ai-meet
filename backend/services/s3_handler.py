import boto3
from django.conf import settings
from django.core.files.storage import FileSystemStorage


class S3Handler:
    """Handles secure file storage with S3 presigned URLs or local MEDIA fallback."""

    def __init__(self):
        self.access_key = settings.AWS_ACCESS_KEY_ID
        self.secret_key = settings.AWS_SECRET_ACCESS_KEY
        self.bucket_name = settings.AWS_STORAGE_BUCKET_NAME
        self.region_name = settings.AWS_S3_REGION_NAME or "us-east-1"
        self.use_s3 = bool(self.access_key and self.secret_key and self.bucket_name)

        if self.use_s3:
            self.client = boto3.client(
                "s3",
                aws_access_key_id=self.access_key,
                aws_secret_access_key=self.secret_key,
                region_name=self.region_name,
            )
            self.local_storage = None
        else:
            self.client = None
            self.local_storage = FileSystemStorage(
                location=settings.MEDIA_ROOT,
                base_url=settings.MEDIA_URL,
            )

    def store_file(self, file, key: str) -> str:
        """Save file to S3 (private) or local media storage and return its key."""
        if hasattr(file, "seek"):
            file.seek(0)

        if self.use_s3:
            extra_args = {"ACL": "private"}
            content_type = getattr(file, "content_type", None)
            if content_type:
                extra_args["ContentType"] = content_type
            try:
                self.client.upload_fileobj(file, self.bucket_name, key, ExtraArgs=extra_args)
            except Exception:
                # Buckets with BucketOwnerEnforced disable ACLs; retry without ACL.
                extra_args.pop("ACL", None)
                if hasattr(file, "seek"):
                    file.seek(0)
                self.client.upload_fileobj(file, self.bucket_name, key, ExtraArgs=extra_args)
            return key

        if self.local_storage.exists(key):
            self.local_storage.delete(key)
        saved_key = self.local_storage.save(key, file)
        return saved_key

    def fetch_file(self, key: str) -> str:
        """Return a presigned S3 URL or local media URL for the stored key."""
        if self.use_s3:
            return self.client.generate_presigned_url(
                "get_object",
                Params={"Bucket": self.bucket_name, "Key": key},
                ExpiresIn=3600,
            )
        return self.local_storage.url(key)

    def update_file(self, key: str, file) -> str:
        """Replace an existing stored file at key and return the key."""
        if hasattr(file, "seek"):
            file.seek(0)

        if self.use_s3:
            return self.store_file(file, key)

        if self.local_storage.exists(key):
            self.local_storage.delete(key)
        return self.local_storage.save(key, file)

    def read_file_bytes(self, key: str) -> bytes:
        """Read raw bytes of a stored file for downstream processing (e.g., transcription)."""
        if self.use_s3:
            response = self.client.get_object(Bucket=self.bucket_name, Key=key)
            return response["Body"].read()

        with self.local_storage.open(key, "rb") as stored_file:
            return stored_file.read()

    def delete_file(self, key: str) -> None:
        """Remove a stored file if it exists."""
        if self.use_s3:
            self.client.delete_object(Bucket=self.bucket_name, Key=key)
        elif self.local_storage.exists(key):
            self.local_storage.delete(key)


s3_handler = S3Handler()
