import { describe, expect, it } from "vitest";

import { hasFileExtension, withSniffedExtension } from "./file-check";
import { buildDocx, buildZip, paragraph, text } from "./zip-fixture";

const UUID = "1f0a3dbf-8d9e-40c1-a6d8-dce754d2e78c";
const utf8 = (s: string) => new TextEncoder().encode(s);

describe("hasFileExtension", () => {
  it("should treat a bare UUID as having no extension", () => {
    expect(hasFileExtension(UUID)).toBe(false);
  });

  it("should recognise normal file names", () => {
    expect(hasFileExtension("bai-lam.ipynb")).toBe(true);
    expect(hasFileExtension("main.py")).toBe(true);
  });
});

describe("withSniffedExtension", () => {
  it("should keep a name that already has an extension", () => {
    const zip = buildZip([{ name: "main.py", content: "print(1)" }]);
    expect(withSniffedExtension("bai.py", "", zip)).toBe("bai.py");
  });

  it("should add .zip to an extension-less ZIP submission", () => {
    const zip = buildZip([{ name: "src/main.py", content: "print(1)" }]);
    expect(withSniffedExtension(UUID, "", zip)).toBe(`${UUID}.zip`);
  });

  it("should add .docx when the ZIP is a Word document", () => {
    const docx = buildDocx(paragraph(text("Câu 1: B")));
    expect(withSniffedExtension(UUID, "", docx)).toBe(`${UUID}.docx`);
  });

  it("should detect PDF and images from magic bytes", () => {
    expect(withSniffedExtension(UUID, "", utf8("%PDF-1.7\n..."))).toBe(`${UUID}.pdf`);
    expect(
      withSniffedExtension(UUID, "", new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0, 0]))
    ).toBe(`${UUID}.png`);
    expect(
      withSniffedExtension(UUID, "", new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0]))
    ).toBe(`${UUID}.jpg`);
  });

  it("should add .ipynb to a notebook saved without extension", () => {
    const nb = utf8('\uFEFF{\n "cells": [], "nbformat": 4}');
    expect(withSniffedExtension(UUID, "", nb)).toBe(`${UUID}.ipynb`);
  });

  it("should add .ipynb to a Colab notebook whose first key is nbformat", () => {
    const colab = utf8(
      `{"nbformat":4,"nbformat_minor":0,"metadata":{"colab":{"provenance":[]}},"cells":[]}`
    );
    expect(withSniffedExtension(UUID, "", colab)).toBe(`${UUID}.ipynb`);
  });

  it("should not mistake an ordinary JSON file for a notebook", () => {
    expect(withSniffedExtension(UUID, "", utf8('{"name": "Khoi"}'))).toBe(
      `${UUID}.txt`
    );
  });

  it("should add .txt to plain code or text", () => {
    expect(withSniffedExtension(UUID, "", utf8("n = int(input())\nprint(n)"))).toBe(
      `${UUID}.txt`
    );
  });

  it("should fall back to the Content-Type for unknown binary bytes", () => {
    const junk = new Uint8Array([0x00, 0x01, 0x02, 0x03]);
    expect(withSniffedExtension(UUID, "application/pdf", junk)).toBe(`${UUID}.pdf`);
    expect(withSniffedExtension(UUID, "", junk)).toBe(UUID);
  });
});
