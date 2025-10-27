# 📚 Bookish - Personal Book Management & AI-Powered Recommendations

A full-stack web application that helps book lovers manage their personal library, discover new books through AI-powered recommendations, and track their reading progress.

![Bookish App](https://img.shields.io/badge/React-19.1.1-blue) ![Node.js](https://img.shields.io/badge/Node.js-Express-green) ![MongoDB](https://img.shields.io/badge/MongoDB-Database-green) ![AI](https://img.shields.io/badge/AI-Gemini-orange)

## ✨ Features

### 🔐 User Authentication
- **Secure Registration & Login** with JWT tokens
- **Password validation** with strength requirements
- **Profile management** with customizable user information
- **Protected routes** for authenticated users only

### 📖 Personal Library Management
- **Digital Bookshelf** to organize your book collection
- **Book Status Tracking** (To Be Read, Reading, Read)
- **Personal Notes** for each book
- **Image Upload** for book covers and personal photos
- **Book Search & Filtering** by genre, author, status, etc.

### 🤖 AI-Powered Recommendations
- **Personalized Recommendations** based on your reading history
- **Smart Search** with genre, page count, and year filters
- **Random Discovery** for exploring new books
- **Gemini AI Integration** for intelligent book suggestions

### 📝 Reading Experience
- **Book Reviews & Ratings** (1-5 stars)
- **Reading Progress Tracking**
- **Personal Notes & Annotations**
- **PDF Export** of your bookshelf

### 🌐 Additional Features
- **Contact Form** with email integration
- **Location-based Features**
- **Responsive Design** for all devices
- **Modern UI/UX** with intuitive navigation

## 🛠️ Tech Stack

### Frontend
- **React 19.1.1** - Modern UI library
- **React Router DOM** - Client-side routing
- **Vite** - Fast build tool and dev server
- **CSS3** - Custom styling and animations
- **JavaScript PDF (jsPDF)** - PDF generation

### Backend
- **Node.js** - Runtime environment
- **Express.js** - Web framework
- **MongoDB** - NoSQL database
- **Mongoose** - MongoDB object modeling
- **JWT** - Authentication tokens
- **bcrypt** - Password hashing

### AI & External Services
- **Google Gemini AI** - Book recommendations
- **SendGrid** - Email services
- **Multer** - File upload handling

## 🚀 Getting Started

### Prerequisites
- Node.js (v14 or higher)
- MongoDB (local or cloud)
- Git

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/TanvirNibir/Bookish-App.git
   cd Bookish-App
   ```

2. **Install backend dependencies**
   ```bash
   cd backend
   npm install
   ```

3. **Install frontend dependencies**
   ```bash
   cd ../frontend
   npm install
   ```

4. **Environment Setup**
   
   Create a `.env` file in the backend directory:
   ```env
   # Database
   MONGO_URI=mongodb://localhost:27017/bookish-app
   TEST_MONGO_URI=mongodb://localhost:27017/bookish-app-test
   
   # JWT Secret
   SECRET=your_jwt_secret_key
   
   # Server
   PORT=4000
   
   # AI Services
   GEMINI_API_KEY=your_gemini_api_key
   
   # Email (Optional)
   SENDGRID_API_KEY=your_sendgrid_api_key
   FROM_EMAIL=your_email@example.com
   ```

5. **Start the development servers**

   **Backend (Terminal 1):**
   ```bash
   cd backend
   npm run dev
   ```

   **Frontend (Terminal 2):**
   ```bash
   cd frontend
   npm run dev
   ```

6. **Access the application**
   - Frontend: http://localhost:5173
   - Backend API: http://localhost:4000

## 📁 Project Structure

```
Bookish-App/
├── backend/
│   ├── controllers/          # API route handlers
│   │   ├── bookControllers.js
│   │   ├── bookRecsControllers.js
│   │   ├── bookShelfControllers.js
│   │   ├── contactController.js
│   │   ├── imagesControllers.js
│   │   ├── notesControllers.js
│   │   ├── searchRecsController.js
│   │   └── userControllers.js
│   ├── middleware/           # Custom middleware
│   │   ├── auth.js
│   │   └── unkownEndpoint.js
│   ├── models/              # Database models
│   │   ├── bookModel.js
│   │   ├── bookShelfModel.js
│   │   └── userModel.js
│   ├── routes/              # API routes
│   │   ├── bookRecsRouter.js
│   │   ├── bookRouter.js
│   │   ├── bookshelfRouter.js
│   │   ├── contactRouter.js
│   │   ├── imageRouter.js
│   │   ├── noteRouter.js
│   │   ├── searchRouter.js
│   │   └── userRouter.js
│   ├── services/            # Business logic
│   │   ├── bookRecs.js
│   │   └── gemini.js
│   ├── tests/               # Test files
│   ├── utils/               # Utility functions
│   ├── app.js               # Express app configuration
│   └── index.js             # Server entry point
├── frontend/
│   ├── src/
│   │   ├── components/      # React components
│   │   │   ├── BookCard.jsx
│   │   │   ├── BookModal.jsx
│   │   │   ├── Bookshelf.jsx
│   │   │   ├── Navbar.jsx
│   │   │   ├── Recommendations.jsx
│   │   │   └── ...
│   │   ├── hooks/           # Custom React hooks
│   │   │   ├── useLogin.jsx
│   │   │   ├── useSignup.jsx
│   │   │   ├── useSearchBar.jsx
│   │   │   └── useProfile.jsx
│   │   ├── pages/           # Page components
│   │   │   ├── Home.jsx
│   │   │   ├── Login.jsx
│   │   │   ├── Signup.jsx
│   │   │   ├── mainPage.jsx
│   │   │   ├── Notes.jsx
│   │   │   └── ...
│   │   ├── styles/          # CSS files
│   │   ├── utils/           # Utility functions
│   │   ├── App.jsx          # Main App component
│   │   └── main.jsx         # React entry point
│   └── vite.config.js       # Vite configuration
└── README.md
```

## 🔧 API Endpoints

### Authentication
- `POST /api/users/signup` - User registration
- `POST /api/users/login` - User login
- `GET /api/users/me` - Get current user profile
- `PUT /api/users/me` - Update user profile

### Bookshelf Management
- `GET /api/bookshelf` - Get user's bookshelf
- `POST /api/bookshelf` - Add book to shelf
- `PUT /api/bookshelf/:id` - Update book details
- `DELETE /api/bookshelf/:id` - Remove book from shelf
- `POST /api/bookshelf/import` - Bulk import books

### AI Recommendations
- `POST /api/book-recommendations/personalized` - Get personalized recommendations
- `POST /api/book-recommendations/search` - Search-based recommendations
- `POST /api/book-recommendations/random` - Random book discovery

### Notes & Images
- `GET /api/bookshelfs/notes/:bookId` - Get book notes
- `POST /api/bookshelfs/notes/:bookId` - Add note
- `PUT /api/bookshelfs/notes/:bookId/:noteId` - Update note
- `DELETE /api/bookshelfs/notes/:bookId/:noteId` - Delete note
- `POST /api/bookshelfs/images/:bookId` - Upload image
- `PUT /api/bookshelfs/images/:bookId/:imageId` - Update image
- `DELETE /api/bookshelfs/images/:bookId/:imageId` - Delete image

### Contact
- `POST /api/contact` - Send contact message

## 🎨 Key Features in Detail

### AI-Powered Recommendations
The app uses Google's Gemini AI to provide intelligent book recommendations based on:
- Your reading history and preferences
- Book ratings and reviews
- Genre preferences
- Reading patterns and habits

### Personal Library Management
- **Smart Organization**: Books are automatically categorized by status
- **Search & Filter**: Find books quickly with advanced filtering options
- **Progress Tracking**: Monitor your reading journey
- **Notes & Reviews**: Keep personal thoughts and ratings

### Modern UI/UX
- **Responsive Design**: Works perfectly on desktop, tablet, and mobile
- **Intuitive Navigation**: Easy-to-use interface
- **Visual Book Cards**: Beautiful book representation
- **Smooth Animations**: Enhanced user experience

## 🧪 Testing

Run the test suite:
```bash
cd backend
npm test
```

## 🚀 Deployment

### Backend Deployment
1. Set up MongoDB Atlas or local MongoDB
2. Configure environment variables
3. Deploy to platforms like Heroku, Railway, or Vercel

### Frontend Deployment
1. Build the production version:
   ```bash
   cd frontend
   npm run build
   ```
2. Deploy to platforms like Vercel, Netlify, or GitHub Pages

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add some amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📝 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 👨‍💻 Author

**Tanvir Nibir**
- GitHub: [@TanvirNibir](https://github.com/TanvirNibir)
- Mobile Development Student at Metropolia University
- Passionate about Mobile & Web Development

## 🙏 Acknowledgments

- Google Gemini AI for intelligent recommendations
- React and Node.js communities
- All the open-source libraries used in this project

## 📞 Support

If you have any questions or need help, please:
1. Check the [Issues](https://github.com/TanvirNibir/Bookish-App/issues) page
2. Create a new issue if your problem isn't already addressed
3. Contact me through the contact form in the app

---

⭐ **Star this repository if you found it helpful!** ⭐
