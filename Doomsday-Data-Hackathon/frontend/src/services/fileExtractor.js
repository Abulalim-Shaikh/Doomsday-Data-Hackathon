import * as pdfjsLib from "pdfjs-dist";
import pdfWorkerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?url";
import JSZip from "jszip";
import { APP_CONFIG } from "../config/appConfig";

// Tell pdf.js where Vite serves its background worker script.
pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

export const ALLOWED_FILE_EXTENSIONS = [".txt", ".pdf", ".doc", ".docx"];
const MAX_FILE_BYTES = 10 * 1024 * 1024; // 10 MB safety limit
const MAX_PDF_PAGES = 25;

function getFileExtension(fileName) {
  const dotIndex = fileName.lastIndexOf(".");
  if (dotIndex === -1) return "";
  return fileName.slice(dotIndex).toLowerCase();
}

async function extractTextFromPdf(arrayBuffer) {
  const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
  const pageCount = Math.min(pdf.numPages, MAX_PDF_PAGES);
  const pages = [];

  for (let pageNum = 1; pageNum <= pageCount; pageNum += 1) {
    const page = await pdf.getPage(pageNum);
    const content = await page.getTextContent();
    const pageText = content.items
      .map((item) => ("str" in item ? item.str : ""))
      .join(" ")
      .replace(/\s+/g, " ")
      .trim();

    if (pageText) {
      pages.push(pageText);
    }
  }

  const combined = pages.join("\n\n").trim();
  if (!combined) {
    throw new Error(
      "No selectable text was found in this PDF (it may be scanned images). Please copy and paste the text or use an OCR tool first."
    );
  }
  return combined;
}

async function extractTextFromDocx(arrayBuffer) {
  const zip = await JSZip.loadAsync(arrayBuffer);
  const xmlFile = zip.file("word/document.xml");

  if (!xmlFile) {
    throw new Error("Could not find document text inside this Word file.");
  }

  const xmlString = await xmlFile.async("string");
  const parser = new DOMParser();
  const xmlDoc = parser.parseFromString(xmlString, "application/xml");

  // Read each Word paragraph (<w:p>) and join its text runs (<w:t>).
  const paragraphs = Array.from(xmlDoc.getElementsByTagName("w:p"));
  const lines = paragraphs
    .map((para) => {
      const runs = Array.from(para.getElementsByTagName("w:t"));
      return runs.map((node) => node.textContent || "").join("").trim();
    })
    .filter(Boolean);

  const combined = lines.join("\n\n").trim();
  if (!combined) {
    throw new Error("This Word document appears to be empty.");
  }
  return combined;
}

function hasMagicBytes(bytes, expected) {
  if (bytes.length < expected.length) return false;
  return expected.every((val, idx) => bytes[idx] === val);
}

// Extracts readable text from .txt, .pdf, .docx, or .doc files right in the browser.
export async function extractTextFromFile(file) {
  if (!file) {
    throw new Error("Please select a file first.");
  }

  const ext = getFileExtension(file.name);
  if (!ALLOWED_FILE_EXTENSIONS.includes(ext)) {
    throw new Error(
      `Unsupported file "${file.name}". Only .txt, .pdf, .doc, and .docx files are accepted.`
    );
  }

  if (file.size > MAX_FILE_BYTES) {
    throw new Error("File is larger than 10 MB. Please upload a smaller document.");
  }

  let extracted = "";

  if (ext === ".txt") {
    extracted = (await file.text()).trim();
  } else if (ext === ".pdf") {
    const buffer = await file.arrayBuffer();
    extracted = await extractTextFromPdf(buffer);
  } else if (ext === ".docx") {
    const buffer = await file.arrayBuffer();
    extracted = await extractTextFromDocx(buffer);
  } else if (ext === ".doc") {
    const buffer = await file.arrayBuffer();
    const header = new Uint8Array(buffer.slice(0, 8));

    // Some .doc files are actually modern ZIP-based .docx files; handle those smoothly.
    if (hasMagicBytes(header, [0x50, 0x4b])) {
      extracted = await extractTextFromDocx(buffer);
    } else if (hasMagicBytes(header, [0xd0, 0xcf, 0x11, 0xe0])) {
      throw new Error(
        "Legacy binary .doc files (Word 97–2003) cannot be decoded safely in the browser. Please save the file as .docx, .pdf, or .txt, or paste the passage."
      );
    } else {
      // Fallback for plain-text files saved with a .doc extension.
      const decoded = new TextDecoder("utf-8", { fatal: false }).decode(buffer).trim();
      if (!decoded || /[\x00-\x08\x0E-\x1F]/.test(decoded.slice(0, 200))) {
        throw new Error(
          "Could not read this .doc file cleanly. Please save it as .docx, .pdf, or .txt."
        );
      }
      extracted = decoded;
    }
  }

  if (!extracted) {
    throw new Error(`No readable text was found inside "${file.name}".`);
  }

  const originalLength = extracted.length;
  const truncated = originalLength > APP_CONFIG.maxCharacters;
  const finalText = truncated ? extracted.slice(0, APP_CONFIG.maxCharacters).trim() : extracted;

  return {
    fileName: file.name,
    text: finalText,
    truncated,
    originalLength,
  };
}
