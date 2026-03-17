import express, { type Express } from "express";
import cors from "cors";
import router from "./routes";
import v1Router from "./routes/v1.js";

const app: Express = express();

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use("/api", router);
app.use(v1Router);

export default app;
