/**
 * What the composer knows about a model. The list it offers comes from
 * `GET /v3/textql/models`; these entries only label the models it recognises.
 * IDs are the proto enum names the API expects, so they go to
 * `POST /v3/textql/chats` as-is.
 */
export const CHAT_MODELS = [
	{
		id: 'MODEL_HAIKU_4_5',
		label: 'Claude Haiku 4.5',
		hint: 'Fast responses for quick tasks',
		provider: 'ANTHROPIC'
	},
	{
		id: 'MODEL_SONNET_5',
		label: 'Claude Sonnet 5',
		hint: 'Balanced speed and quality',
		provider: 'ANTHROPIC'
	},
	{
		id: 'MODEL_OPUS_4_8',
		label: 'Claude Opus 4.8',
		hint: 'Highest capability for hard work',
		provider: 'ANTHROPIC'
	}
] as const;

export type ChatModelId = (typeof CHAT_MODELS)[number]['id'];

export const DEFAULT_CHAT_MODEL: ChatModelId = 'MODEL_SONNET_5';

/** Display names only; the backend supplies the configured model ID. */
export const CHAT_MODEL_LABELS: Readonly<Record<string, string>> = {
	...Object.fromEntries(CHAT_MODELS.map(({ id, label }) => [id, label])),
	MODEL_OPUS_5: 'Claude Opus 5'
};

export type ChatModelOption = {
	id: string;
	label: string;
	hint: string;
	provider: string | null;
};

const PROVIDER_BY_FAMILY: Readonly<Record<string, string>> = {
	HAIKU: 'ANTHROPIC',
	SONNET: 'ANTHROPIC',
	OPUS: 'ANTHROPIC',
	GPT: 'OPENAI',
	GEMINI: 'GEMINI'
};

const UPPERCASE_WORDS = new Set(['GPT', 'GLM']);

/** `MODEL_GPT_6_1_SOL` -> `GPT 6.1 Sol`, for models newer than this file. */
function labelFromId(id: string): string {
	const parts: string[] = [];
	for (const token of id.replace(/^MODEL_/, '').split('_')) {
		const previous = parts.at(-1);
		if (/^\d+$/.test(token) && previous && /\d$/.test(previous)) {
			parts[parts.length - 1] = `${previous}.${token}`;
		} else if (UPPERCASE_WORDS.has(token) || /\d/.test(token)) {
			parts.push(token);
		} else {
			parts.push(token.charAt(0) + token.slice(1).toLowerCase());
		}
	}
	return parts.join(' ');
}

export function chatModelOption(id: string): ChatModelOption {
	const known = CHAT_MODELS.find((entry) => entry.id === id);
	if (known) return { ...known };
	return {
		id,
		label: CHAT_MODEL_LABELS[id] ?? labelFromId(id),
		hint: '',
		provider: PROVIDER_BY_FAMILY[id.replace(/^MODEL_/, '').split('_')[0]] ?? null
	};
}

export function isChatModelId(model: string): boolean {
	return /^MODEL_[A-Z0-9_]+$/.test(model);
}
