export const browserTools = [
  {
    name: 'open_page',
    description: 'Navigate the browser to a URL. Always waits for the page to load before returning. A 2-second delay is applied automatically before navigation to avoid bot detection.',
    input_schema: {
      type: 'object',
      properties: {
        url: { type: 'string', description: 'Full URL to navigate to' }
      },
      required: ['url']
    }
  },
  {
    name: 'get_page_text',
    description: 'Get the visible text content of the current page. Use this to read company names, job titles, funding info, ATS signals, and all other page content. Prefer this over take_screenshot.',
    input_schema: {
      type: 'object',
      properties: {
        selector: { type: 'string', description: 'Optional CSS selector to scope the extraction (e.g. "main", ".job-list")' }
      }
    }
  },
  {
    name: 'get_elements',
    description: 'Get all visible interactive elements on the page (buttons, links, inputs) with their labels and pixel positions. Use this to find Apply button URLs or navigation links.',
    input_schema: {
      type: 'object',
      properties: {}
    }
  },
  {
    name: 'click_element',
    description: 'Click a button or link by its visible text label. Use for pagination ("Next", "Load more"), tab navigation, or expanding job listings.',
    input_schema: {
      type: 'object',
      properties: {
        textHint: { type: 'string', description: 'Visible label of the element to click (e.g. "Next", "Load more", "See all jobs")' }
      },
      required: ['textHint']
    }
  },
  {
    name: 'scroll_page',
    description: 'Scroll the page up or down to load more content or reveal hidden elements.',
    input_schema: {
      type: 'object',
      properties: {
        direction: { type: 'string', enum: ['down', 'up'] },
        amount: { type: 'number', description: 'Pixels to scroll (default 600)' }
      },
      required: ['direction']
    }
  },
  {
    name: 'execute_script',
    description: 'Execute JavaScript on the page. Use to check Apply button destination URLs (ATS detection) or extract structured data not visible in page text. Top-level return is supported.',
    input_schema: {
      type: 'object',
      properties: {
        code: { type: 'string', description: 'JavaScript to run. Use return for multi-statement scripts.' }
      },
      required: ['code']
    }
  }
];

export const submitProspectsTool = {
  name: 'submit_prospects',
  description: 'Submit the final list of qualified and enriched prospects with drafted outreach emails. Call this once when you have reached the limit or exhausted the data sources.',
  input_schema: {
    type: 'object',
    properties: {
      prospects: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            company:          { type: 'string', description: 'Company name' },
            website:          { type: 'string', description: 'Company website URL' },
            intent_score:     { type: 'integer', minimum: 0, maximum: 4 },
            open_tech_roles:  { type: 'integer', description: 'Number of open technical roles found' },
            funding_stage:    { type: 'string', description: 'e.g. Series B, Series C, Seed, Unknown' },
            ats_detected:     { type: 'boolean', description: 'True if Greenhouse or Lever found in apply URLs' },
            outreach_subject: { type: 'string', description: 'Email subject line (max 8 words, no punctuation)' },
            outreach_body:    { type: 'string', description: 'Email body (exactly 3 sentences, plain text)' },
            source_url:       { type: 'string', description: 'URL where this company was found' }
          },
          required: ['company', 'website', 'intent_score', 'open_tech_roles', 'funding_stage', 'ats_detected', 'outreach_subject', 'outreach_body', 'source_url']
        }
      }
    },
    required: ['prospects']
  }
};
