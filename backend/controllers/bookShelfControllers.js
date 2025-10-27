const Bookshelf = require('../models/bookShelfModel');
const mongoose = require('mongoose');

const normalizeStatus = (status = "") => {
    const s = String(status || "").trim().toUpperCase();
    if (s === "TO BE READ" || s === "TBR") return "TBR";
    if (s === "IN PROGRESS" || s === "READING") return "READING";
    if (s === "READ") return "READ";
    return "TBR";
};

// GET /api/bookshelf
const getAllBookshelfs = async (req, res) => {
    try {
        // Only get books for the authenticated user
        const bookshelfs = await Bookshelf.find({ userId: req.user._id });
        res.status(200).json(bookshelfs);
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: "Failed to retrieve bookshelf books" });
    }
};

// POST /api/bookshelf/import  (bulk import)
const importBookshelfs = async (req, res) => {
    try {
        const incoming = Array.isArray(req.body?.books) ? req.body.books : [];
        if (!incoming.length) {
            return res.status(400).json({ message: "No books provided for import" });
        }

        let createdCount = 0;
        let skippedCount = 0;
        const createdItems = [];

        for (const raw of incoming) {
            const title = String(raw?.title || "").trim();
            const author = String(raw?.author || "Unknown").trim();
            if (!title) { skippedCount++; continue; }

            const exists = await Bookshelf
                .findOne({ userId: req.user._id, title, author })
                .collation({ locale: "en", strength: 2 });

            if (exists) { skippedCount++; continue; }

            const payload = {
                title,
                author,
                description: raw?.description || "",
                booktheme: raw?.booktheme || "",
                genre: raw?.genre || "",
                published: (raw?.published != null && !Number.isNaN(Number(raw?.published))) ? Number(raw.published) : undefined,
                status: normalizeStatus(raw?.status),
                notes: Array.isArray(raw?.notes) ? raw.notes : [],
                images: Array.isArray(raw?.images) ? raw.images : [],
                userId: req.user._id,
            };

            const created = await Bookshelf.create(payload);
            createdItems.push(created);
            createdCount++;
        }

        return res.status(201).json({ createdCount, skippedCount, created: createdItems });
    } catch (error) {
        console.error("Import failed:", error);
        return res.status(500).json({ message: "Failed to import bookshelf books" });
    }
};

// POST /api/bookshelf  (duplicate-safe)
const createBookshelf = async (req, res) => {
    try {
        const title = (req.body.title || "").trim();
        const author = (req.body.author || "").trim();
        if (!title) return res.status(400).json({ message: "Title is required" });

        const exists = await Bookshelf
            .findOne({ userId: req.user._id, title, author })
            .collation({ locale: "en", strength: 2 });

        if (exists) {
            return res.status(409).json({ message: "Book already exists in your shelf" });
        }

        const newBookshelf = await Bookshelf.create({ ...req.body, userId: req.user._id, title, author });
        return res.status(201).json(newBookshelf);
    } catch (error) {
        if (error?.code === 11000) {
            return res.status(409).json({ message: "Book already exists in your shelf" });
        }
        res.status(400).json({ message: "Failed to create bookshelf book" });
    }
};

// GET /api/bookshelf/:bookshelfId
const getBookshelfById = async (req, res) => {
    const { bookshelfId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(bookshelfId)) {
        return res.status(400).json({ message: "Invalid bookshelf book ID" });
    }
    try {
        const bookshelf = await Bookshelf.findOne({ _id: bookshelfId, userId: req.user._id });
        if (bookshelf) return res.status(200).json(bookshelf);
        return res.status(404).json({ message: "Bookshelf book not found" });
    } catch (err) {
        res.status(500).json({ message: "Failed to retrieve bookshelf book" });
    }
};

// PUT /api/bookshelf/:bookshelfId
const updateBookshelf = async (req, res) => {
    const { bookshelfId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(bookshelfId)) {
        return res.status(400).json({ message: "Invalid bookshelf book ID" });
    }
    try {
        const updatedBookshelf = await Bookshelf.findOneAndUpdate(
            { _id: bookshelfId, userId: req.user._id },
            { $set: req.body },                // ← only set what came in
            { new: true, runValidators: true } // ← keep validators on
        );
        if (updatedBookshelf) return res.status(200).json(updatedBookshelf);
        return res.status(404).json({ message: "Bookshelf book not found" });
    } catch (error) {
        res.status(500).json({ message: "Failed to update bookshelf book" });
    }
};


// DELETE /api/bookshelf/:bookshelfId
const deleteBookshelf = async (req, res) => {
    const { bookshelfId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(bookshelfId)) {
        return res.status(400).json({ message: "Invalid bookshelf book ID" });
    }
    try {
        const deletedBookshelf = await Bookshelf.findOneAndDelete({ _id: bookshelfId, userId: req.user._id });
        if (deletedBookshelf) return res.status(200).json({ message: "Bookshelf book deleted successfully" });
        return res.status(404).json({ message: "Bookshelf book not found" });
    } catch (err) {
        res.status(500).json({ message: "Failed to delete bookshelf book" });
    }
};

module.exports = {
    getAllBookshelfs,
    createBookshelf,
    getBookshelfById,
    updateBookshelf,
    deleteBookshelf,
    importBookshelfs
};