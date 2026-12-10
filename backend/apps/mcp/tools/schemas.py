from pydantic import BaseModel, ConfigDict


class AccountSettings(BaseModel):
    model_config = ConfigDict(extra="forbid")


class FeedbackBoard(BaseModel):
    repository: str | None
    board_url: str | None


class PostedFeedback(BaseModel):
    issue_number: int
    issue_url: str
