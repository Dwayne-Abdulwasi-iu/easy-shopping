# Easy Shopping - African Marketplace

A comprehensive e-commerce platform for African countries with multiple payment gateways and admin dashboard.

## Features
- 🌍 African country restrictions
- 👨‍💼 Admin dashboard with user location tracking  
- 💳 Multiple payment gateways (PayPal, Paystack, Stripe, etc.)
- 🛒 Marketplace integration (Temu/AliExpress links)
- 📧 Email verification system
- 🔐 JWT authentication
- 🖼️ Product image uploads persisted in MongoDB GridFS

## Quick Start
1. Install dependencies: npm install
2. Backend: cd backend && npm install
3. Copy backend/.env.example to backend/.env
4. Start frontend: npm run frontend:dev
5. Start backend: npm run backend:dev

## API Endpoints
- /api/auth/* - Authentication
- /api/products/* - Product browsing
- /api/orders/* - Order management  
- /api/admin/* - Admin dashboard
- /api/payments/* - Payment gateways

Built with Next.js, Express, TypeScript, and Tailwind CSS.

Uploaded product image files are stored in MongoDB GridFS (`productImages.files` and `productImages.chunks`); product records continue to store their image paths. Images previously uploaded to the backend filesystem are not migrated automatically.
