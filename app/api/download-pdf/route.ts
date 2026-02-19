//@ts-nocheck

import { NextRequest, NextResponse } from "next/server";
import puppeteer from "puppeteer";

/**
 * POST /api/download-pdf
 * Generates a PDF from a provided URL or HTML content.
 * Handles authentication by passing cookies from the request.
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { url, html } = body;

    if (!url && !html) {
      return NextResponse.json(
        { error: "URL or HTML content is required" },
        { status: 400 }
      );
    }

    // Launch Puppeteer
    const browser = await puppeteer.launch({
      headless: true,
      args: ["--no-sandbox", "--disable-setuid-sandbox"],
    });

    const page = await browser.newPage();
    
    // Set viewport to A4 size
    await page.setViewport({
      width: 595,
      height: 842,
      deviceScaleFactor: 1,
    });

    // Pass Authentication Cookies to Puppeteer
    // This allows Puppeteer to access protected pages (like dashboard/proposals)
    const cookies = req.cookies.getAll();
    if (cookies.length > 0) {
      // Determine the domain/url for the cookies
      // If a URL is provided, use that. Otherwise fallback to localhost for HTML rendering context
      const targetUrl = url || "http://localhost:3000";
      
      const puppeteerCookies = cookies.map((cookie) => ({
        name: cookie.name,
        value: cookie.value,
        url: targetUrl, 
      }));

      await page.setCookie(...puppeteerCookies);
    }

    // Navigate to URL or set HTML content
    if (url) {
      await page.goto(url, {
        waitUntil: ["networkidle0", "domcontentloaded"],
        timeout: 60000, 
      });
    } else if (html) {
      await page.setContent(html, {
        waitUntil: ["networkidle0", "domcontentloaded"],
        timeout: 60000,
      });
    }

    // Wait extra for fonts and images to be perfectly ready
    await new Promise(resolve => setTimeout(resolve, 2000));

    // Generate PDF
    const defaultOptions = {
        format: "A4",
        printBackground: true,
        preferCSSPageSize: true,
        displayHeaderFooter: false,
        margin: {
            top: "0px",
            bottom: "0px",
            left: "0px",
            right: "0px",
        },
    };

    const pdfOptions = { 
        ...defaultOptions, 
        ...(body.pdfOptions || {}) 
    };

    const pdfBuffer = await page.pdf(pdfOptions);

    await browser.close();

    // Return the PDF
    return new NextResponse(pdfBuffer, {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": 'attachment; filename="proposal.pdf"',
      },
    });

  } catch (error: any) {
    console.error("PDF Generation Error:", error);
    return NextResponse.json(
      { error: error.message || "Failed to generate PDF" },
      { status: 500 }
    );
  }
}
