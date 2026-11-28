from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    database_url: str
    resend_api_key: str = ""
    ollama_base_url: str = "http://localhost:11434"
    ollama_model: str = "kestrel-4b:latest"
    jwt_secret: str = ""
    owner_password_hash: str = ""
    access_token_expire_days: int = 30


settings = Settings()
