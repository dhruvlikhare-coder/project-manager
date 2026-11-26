from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    mongodb_url: str = "mongodb://localhost:27017"
    database_name: str = "pms"
    secret_key: str = "change-this-in-production"
    algorithm: str = "HS256"
    access_token_expire_minutes: int = 60
    max_file_size_mb: int = 10
    upload_dir: str = "uploads"

    class Config:
        env_file = ".env"


settings = Settings()
