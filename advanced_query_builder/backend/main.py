from fastapi import FastAPI
from app.routers import schema, query
from app.database import init_db

app = FastAPI(title="Advanced Query Builder")

@app.on_event("startup")
async def startup():
    await init_db()

app.include_router(schema.router, prefix="/schema", tags=["Schema"])
app.include_router(query.router, prefix="/query", tags=["Query"])
