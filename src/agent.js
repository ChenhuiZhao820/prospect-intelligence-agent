import Anthropic from '@anthropic-ai/sdk';
import { browserTools, submitProspectsTool } from './tools.js';
import { buildSystemPrompt } from './prompts.js';

const NAV_DELAY_MS = 2000;

async function executeTool(bridge, name, input) {
  switch (name) {
    case 'open_page': {
      await new Promise(r => setTimeout(r, NAV_DELAY_MS));
      await bridge.request({ type: 'navigate', url: input.url });
      return `Navigated to ${input.url}`;
    }
    case 'get_page_text': {
      const res = await bridge.request({ type: 'get_page_text', selector: input.selector });
      return res.text || '(page is empty)';
    }
    case 'get_elements': {
      const res = await bridge.request({ type: 'get_elements' });
      if (!res.elements?.length) return 'No interactive elements found on this page.';
      return res.elements
        .map(e => `${e.index}. ${e.type} "${e.label}"${e.value ? ` [value: "${e.value}"]` : ''} — x:${e.x} y:${e.y} w:${e.width} h:${e.height}`)
        .join('\n');
    }
    case 'click_element': {
      const res = await bridge.request({ type: 'click_element', textHint: input.textHint });
      return res.success ? res.message : `Could not click "${input.textHint}": ${res.message}`;
    }
    case 'scroll_page': {
      await bridge.request({ type: 'scroll_page', direction: input.direction, amount: input.amount ?? 600 });
      return `Scrolled ${input.direction} ${input.amount ?? 600}px`;
    }
    case 'execute_script': {
      const res = await bridge.request({ type: 'execute_script', code: input.code });
      return `Result: ${res.result}${res.alert ? `\nPAGE ALERT: "${res.alert}"` : ''}`;
    }
    default:
      throw new Error(`Unknown tool: ${name}`);
  }
}

export async function runAgent(bridge, flags) {
  const client = new Anthropic();
  const tools = [...browserTools, submitProspectsTool];
  const systemPrompt = buildSystemPrompt(flags);

  const messages = [
    {
      role: 'user',
      content: `Start the prospect intelligence run now. Search LinkedIn Jobs, Wellfound, and Crunchbase. Score each company, enrich qualifying ones, draft outreach, then call submit_prospects.\n\nParameters: limit=${flags.limit}, min_score=${flags.minScore}${flags.vertical ? `, vertical=${flags.vertical}` : ''}`
    }
  ];

  console.log('[pi-agent] Agent started. Claude is running the browser...\n');

  while (true) {
    const response = await client.messages.create({
      model: 'claude-opus-4-7',
      max_tokens: 16000,
      system: [
        { type: 'text', text: systemPrompt, cache_control: { type: 'ephemeral' } }
      ],
      tools,
      messages
    });

    messages.push({ role: 'assistant', content: response.content });

    for (const block of response.content) {
      if (block.type === 'text' && block.text.trim()) {
        console.log(`[claude] ${block.text.trim()}\n`);
      }
    }

    if (response.stop_reason === 'end_turn') {
      console.log('[pi-agent] Agent finished without calling submit_prospects.');
      return [];
    }

    if (response.stop_reason === 'tool_use') {
      const toolResults = [];
      let submittedProspects = null;

      for (const block of response.content) {
        if (block.type !== 'tool_use') continue;

        if (block.name === 'submit_prospects') {
          submittedProspects = block.input.prospects;
          toolResults.push({
            type: 'tool_result',
            tool_use_id: block.id,
            content: `Received ${submittedProspects.length} prospects. Writing output files.`
          });
          continue;
        }

        console.log(`  [tool] ${block.name}(${JSON.stringify(block.input).slice(0, 80)}...)`);

        let result;
        try {
          result = await executeTool(bridge, block.name, block.input);
        } catch (err) {
          result = `Error: ${err.message}`;
          console.error(`  [tool error] ${block.name}: ${err.message}`);
        }

        toolResults.push({
          type: 'tool_result',
          tool_use_id: block.id,
          content: result
        });
      }

      messages.push({ role: 'user', content: toolResults });

      if (submittedProspects !== null) return submittedProspects;
    }
  }
}
