import {Router} from "express";
import { getPublicOwnerProfile } from "./public.controllers.js";

const publicRoutes = Router();
publicRoutes.get( "/owners/:slug", getPublicOwnerProfile);

export default publicRoutes;