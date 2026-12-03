import "dotenv/config";
import express from "express";
import cors from "cors"
import { connectDb } from "./src/config/db.js";
import authRoutes from "./src/modules/auth/auth.routes.js";
import onboardingRoutes from "./src/modules/onboarding/onboarding.routes.js";
import propertyRoutes from "./src/modules/properties/properties.routes.js";
import messagesRoutes from "./src/modules/messages/messages.routes.js";
import emailRouter from "./src/modules/email/email.route.js";
import savedPropertiesRoutes from "./src/modules/savedProperties/savedPropertyRoutes.js";
import adminRoutes from "./src/modules/admin/admin.routes.js";
import serviceProviderRoutes from "./src/modules/serviceProviders/service-providers.routes.js";
import supportRoutes from "./src/modules/customer-support/support.routes.js";
import { apiLimiter } from "./src/middleware/rate-limit.middleware.js";
import publicRoutes from "./src/modules/public/public.routes.js";



const app = express()
const PORT = process.env.PORT
const googleClientId = process.env.GOOGLE_CLIENT_ID;
const googleClientSecret = process.env.GOOGLE_CLIENT_SECRET;
console.log( "Google OAuth configured:", Boolean(googleClientId && googleClientSecret) );

app.use(express.json())
app.use(cors())
app.use("/api", apiLimiter);
app.use('/api/auth', authRoutes)
app.use('/api/onboarding', onboardingRoutes)
app.use('/api/properties', propertyRoutes)
app.use('/api/messages/conversations', messagesRoutes)
app.use("/api/email", emailRouter);
app.use("/api/saved-properties", savedPropertiesRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/service-providers', serviceProviderRoutes);
app.use('/api/support', supportRoutes);
app.use('/api/public', publicRoutes);
app.get('/', (_, res)=>{ return res.json({ message:"Welcome to GreenSpringHomes" }) })
console.log(PORT);

connectDb().then(()=>{
    app.listen(PORT,()=>{
        console.log(`Server Running on ${PORT}`);        
    })
})