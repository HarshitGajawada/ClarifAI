import { Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import { prisma } from '../lib/prisma';
import puppeteer from 'puppeteer';
import axios from 'axios';

export const generateReport = async (req: AuthRequest, res: Response) => {
  try {
    const { productId } = req.params;

    if (!req.user) {
      res.status(401).json({ error: 'Not authenticated' });
      return;
    }

    // Get product with all details
    const product = await prisma.product.findUnique({
      where: { id: productId },
      include: {
        company: true,
        answers: {
          include: {
            question: {
              select: {
                id: true,
                text: true,
                type: true,
                category: true,
              },
            },
          },
        },
      },
    });

    if (!product) {
      res.status(404).json({ error: 'Product not found' });
      return;
    }

    // Check access
    if (req.user.role !== 'ADMIN' && req.user.companyId !== product.companyId) {
      res.status(403).json({ error: 'Access denied' });
      return;
    }

    // Scrape additional product information if website URL is provided
    let scrapedData: any = {};
    if (product.company && product.company.website) {
      try {
        const browser = await puppeteer.launch({
          headless: true,
          args: ['--no-sandbox', '--disable-setuid-sandbox'],
        });
        const page = await browser.newPage();
        await page.goto(product.company.website, { waitUntil: 'networkidle2', timeout: 30000 });

        scrapedData = await page.evaluate(() => {
          return {
            title: document.title,
            metaDescription: document.querySelector('meta[name="description"]')?.getAttribute('content'),
            ogImage: document.querySelector('meta[property="og:image"]')?.getAttribute('content'),
          };
        });

        await browser.close();
      } catch (scrapeError) {
        console.error('Scraping error:', scrapeError);
        // Continue even if scraping fails
      }
    }

    // Generate report content using AI service
    const aiServiceUrl = process.env.AI_SERVICE_URL || 'http://localhost:8000';
    
    const reportContext = {
      product: {
        name: product.name,
        description: product.description,
        category: product.category,
      },
      company: {
        name: product.company?.name || 'Unknown',
        website: product.company?.website || '',
      },
      answers: product.answers.map((a: any) => ({
        question: a.question.text,
        category: a.question.category,
        answer: a.value,
      })),
      scrapedData,
    };

    let reportContent = '';
    let transparencyScore = 0;

    try {
      const aiResponse = await axios.post(
        `${aiServiceUrl}/api/generate-report`,
        reportContext
      );
      reportContent = aiResponse.data.report;
      transparencyScore = aiResponse.data.score || 0;
    } catch (aiError) {
      console.error('AI service error:', aiError);
      // Generate basic report if AI service fails
      reportContent = generateBasicReport(product, product.answers);
      transparencyScore = calculateBasicScore(product.answers);
    }

    // Calculate category scores
    const categoryScores = calculateCategoryScores(product.answers);

    // Check if report already exists
    const existingReport = await prisma.report.findUnique({
      where: { productId },
    });

    let report;

    if (existingReport) {
      report = await prisma.report.update({
        where: { id: existingReport.id },
        data: {
          summary: reportContent,
          overallScore: transparencyScore,
          categoryScores,
          insights: scrapedData,
          updatedAt: new Date(),
        },
      });
    } else {
      report = await prisma.report.create({
        data: {
          productId,
          summary: reportContent,
          overallScore: transparencyScore,
          categoryScores,
          insights: scrapedData,
        },
      });
    }

    // Update product status to COMPLETED
    await prisma.product.update({
      where: { id: productId },
      data: { status: 'COMPLETED' },
    });

    res.json({ report });
  } catch (error) {
    console.error('Generate report error:', error);
    res.status(500).json({ error: 'Failed to generate report' });
      return;
  }
};

export const getReport = async (req: AuthRequest, res: Response) => {
  try {
    const { productId } = req.params;

    const report = await prisma.report.findUnique({
      where: { productId },
      include: {
        product: {
          include: {
            company: {
              select: {
                id: true,
                name: true,
                website: true,
              },
            },
          },
        },
      },
    });

    if (!report) {
      res.status(404).json({ error: 'Report not found' });
      return;
    }

    res.json({ report });
  } catch (error) {
    console.error('Get report error:', error);
    res.status(500).json({ error: 'Failed to fetch report' });
      return;
  }
};

export const publishReport = async (req: AuthRequest, res: Response) => {
  try {
    const { productId } = req.params;

    if (!req.user) {
      res.status(401).json({ error: 'Not authenticated' });
      return;
    }

    const product = await prisma.product.findUnique({
      where: { id: productId },
    });

    if (!product) {
      res.status(404).json({ error: 'Product not found' });
      return;
    }

    // Check access
    if (req.user.role !== 'ADMIN' && req.user.companyId !== product.companyId) {
      res.status(403).json({ error: 'Access denied' });
      return;
    }

    // Update product status to PUBLISHED
    await prisma.product.update({
      where: { id: productId },
      data: { status: 'PUBLISHED' },
    });

    res.json({ message: 'Report published successfully' });
  } catch (error) {
    console.error('Publish report error:', error);
    res.status(500).json({ error: 'Failed to publish report' });
      return;
  }
};

// Helper functions
function generateBasicReport(product: any, answers: any[]): string {
  let report = `# Transparency Report: ${product.name}\n\n`;
  report += `**Company:** ${product.company?.name || 'Unknown'}\n\n`;
  report += `**Category:** ${product.category}\n\n`;
  report += `## Product Information\n\n`;

  if (product.description) {
    report += `${product.description}\n\n`;
  }

  report += `## Questionnaire Responses\n\n`;

  const categorizedAnswers: any = {};
  answers.forEach((answer) => {
    const category = answer.question.category;
    if (!categorizedAnswers[category]) {
      categorizedAnswers[category] = [];
    }
    categorizedAnswers[category].push(answer);
  });

  Object.keys(categorizedAnswers).forEach((category) => {
    report += `### ${category.charAt(0).toUpperCase() + category.slice(1)}\n\n`;
    categorizedAnswers[category].forEach((answer: any) => {
      report += `**${answer.question.text}**\n`;
      report += `${answer.value}\n\n`;
    });
  });

  return report;
}

function calculateBasicScore(answers: any[]): number {
  // Simple scoring: percentage of questions answered
  const totalPossible = 100;
  const answeredCount = answers.length;
  const score = Math.min(Math.round((answeredCount / 27) * totalPossible), 100);
  return score;
}

function calculateCategoryScores(answers: any[]): Record<string, number> {
  const categoryScores: Record<string, number> = {};
  const categoryCounts: Record<string, { answered: number; total: number }> = {};

  answers.forEach((answer) => {
    const category = answer.question.category;
    if (!categoryCounts[category]) {
      categoryCounts[category] = { answered: 0, total: 0 };
    }
    categoryCounts[category].answered += 1;
    categoryCounts[category].total += 1;
  });

  Object.keys(categoryCounts).forEach((category) => {
    const { answered, total } = categoryCounts[category];
    categoryScores[category] = Math.round((answered / total) * 100);
  });

  return categoryScores;
}
