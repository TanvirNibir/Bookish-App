const express = require("express");
const router = express.Router();
const {
  getAllBookshelfs,
  createBookshelf,
  getBookshelfById,
  updateBookshelf,
  deleteBookshelf,
  importBookshelfs
} = require("../controllers/bookShelfControllers");

const auth = require('../middleware/auth');

router.use(auth) 
router.get("/", getAllBookshelfs);
router.post("/", createBookshelf);
router.post("/import", importBookshelfs);
router.get("/:bookshelfId", getBookshelfById);
router.put("/:bookshelfId", updateBookshelf);
router.delete("/:bookshelfId", deleteBookshelf);

module.exports = router;
