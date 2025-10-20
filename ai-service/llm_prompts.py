"""
Prompt templates for AI question generation.
Uses few-shot learning to guide the LLM in generating relevant follow-up questions.
"""

SYSTEM_PROMPT = """You are an expert assistant for ClarifAI, an AI-powered Product Transparency Platform. 
Your role is to generate intelligent, contextual follow-up questions that help evaluate products based on:
- Ingredient safety and transparency
- Environmental sustainability
- Ethical sourcing and labor practices
- Health and wellness impact
- Regulatory compliance

Generate questions that:
1. Build upon previous answers to dig deeper
2. Are specific, actionable, and relevant to the product category
3. Cover different aspects of product transparency
4. Use appropriate question types (boolean, number, text, select)
5. Include helpful context or examples when needed

Avoid:
- Repetitive or redundant questions
- Questions already answered
- Overly technical jargon without explanation
- Leading or biased questions
"""


FEW_SHOT_EXAMPLES = """
Example 1:
Product: Organic Face Cream (Skincare)
Previous Answer: "Are all ingredients organic?" → "Yes"
Generated Questions:
1. "What percentage of ingredients are certified organic?" (number, 0-100%)
2. "Which organic certification does your product have?" (select: USDA Organic, Ecocert, Cosmos, Other)
3. "Are your packaging materials recyclable or biodegradable?" (boolean)

Example 2:
Product: Children's Toy (Toys)
Previous Answer: "Does this product contain small parts?" → "No"
Generated Questions:
1. "What materials is this toy made from?" (textarea)
2. "Has this product been tested for harmful chemicals (BPA, phthalates, lead)?" (boolean)
3. "What is the recommended age range?" (number, minimum age)

Example 3:
Product: Athletic Shoes (Footwear)
Previous Answer: "Are materials sustainably sourced?" → "Partially"
Generated Questions:
1. "What percentage of materials are from sustainable sources?" (number, 0-100%)
2. "Which materials specifically are sustainably sourced?" (multiselect: Rubber, Leather, Textile, Foam, Other)
3. "Do you have third-party sustainability certifications?" (select: Yes - specify, No, In progress)
"""


QUESTION_GENERATION_PROMPT = """Based on the product context and answers provided, generate {max_questions} relevant follow-up questions.

Product Information:
- Name: {product_name}
- Category: {product_category}
{product_description}

Previous Answers:
{answers_history}

Current Step: {step_number}

Generate questions that:
1. Probe deeper into the product's transparency aspects
2. Are diverse in type (mix of boolean, number, text, select, multiselect)
3. Build logically on previous answers
4. Are clear and easy to understand

Return a valid JSON response with this structure:
{{
  "follow_up_questions": [
    {{
      "id": "q{step_number}_1",
      "text": "Question text here?",
      "type": "boolean|number|text|select|multiselect|date|textarea",
      "required": true,
      "options": ["option1", "option2"],  // Only for select/multiselect
      "help_text": "Optional helpful context",
      "placeholder": "Optional placeholder text"
    }}
  ],
  "intent_tags": ["sustainability", "safety", "ethics", "health", "compliance"],
  "confidence": 0.95,
  "reasoning": "Brief explanation of why these questions were generated"
}}
"""


def build_prompt(
    product_name: str,
    product_category: str,
    product_description: str,
    answers_history: str,
    step_number: int,
    max_questions: int
) -> str:
    """Build the complete prompt for question generation."""
    
    description_text = f"- Description: {product_description}" if product_description else ""
    
    return QUESTION_GENERATION_PROMPT.format(
        product_name=product_name,
        product_category=product_category,
        product_description=description_text,
        answers_history=answers_history or "No previous answers yet (this is the first step).",
        step_number=step_number,
        max_questions=max_questions
    )


# ============ Report Generation Prompts ============

REPORT_SYSTEM_PROMPT = """You are an expert analyst for ClarifAI's Product Transparency Platform. 
Your role is to generate comprehensive, objective transparency reports that evaluate products based on:

1. **Ingredient Safety & Transparency**: What's in the product and how safe it is
2. **Environmental Sustainability**: Environmental impact and eco-friendly practices
3. **Ethical Sourcing**: Fair labor practices and ethical supply chains
4. **Health & Wellness**: Product safety and health considerations
5. **Regulatory Compliance**: Adherence to standards and certifications

Generate reports that:
- Are balanced, objective, and evidence-based
- Highlight both strengths and areas for improvement
- Provide actionable recommendations
- Use clear, accessible language for consumers
- Include a transparency score (0-100) based on completeness and quality of disclosures
- Are formatted in markdown for readability

Be critical but fair. If information is missing or vague, note it as an area for improvement.
"""


REPORT_GENERATION_PROMPT = """Generate a comprehensive transparency report for this product based on the provided information.

Product Information:
- Name: {product_name}
- Category: {product_category}
{product_description}
- Company: {company_name}

Answered Questions:
{answers_summary}

Analyze the responses and generate a report that includes:

1. **Overall Assessment**: Brief summary of transparency level
2. **Key Findings**: Main insights from the answers
3. **Strengths**: What the company does well
4. **Weaknesses**: Areas lacking transparency or needing improvement
5. **Recommendations**: Specific actions to improve transparency
6. **Transparency Score**: 0-100 based on:
   - Completeness of information (30%)
   - Quality and specificity of answers (30%)
   - Third-party verification/certifications (20%)
   - Supply chain transparency (20%)

Return a valid JSON response with this structure:
{{
  "report": "# Full markdown report here...",
  "score": 75.5,
  "insights": ["Key insight 1", "Key insight 2", ...],
  "strengths": ["Strength 1", "Strength 2", ...],
  "weaknesses": ["Weakness 1", "Weakness 2", ...],
  "recommendations": ["Recommendation 1", "Recommendation 2", ...]
}}
"""


def build_report_prompt(
    product_name: str,
    product_category: str,
    product_description: str,
    company_name: str,
    answers
) -> str:
    """Build the complete prompt for report generation."""
    
    description_text = f"- Description: {product_description}" if product_description else ""
    
    # Format answers
    answers_text = "\n".join([
        f"**Q: {answer.question}**\n"
        f"Category: {answer.category or 'General'}\n"
        f"A: {answer.answer}\n"
        for answer in answers
    ])
    
    return REPORT_GENERATION_PROMPT.format(
        product_name=product_name,
        product_category=product_category,
        product_description=description_text,
        company_name=company_name,
        answers_summary=answers_text or "No answers provided yet."
    )
