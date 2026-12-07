/**
 * The FastAPI backend (`backend/app/textql_router.py`). Vite proxies `/v3` to
 * it in dev, so TextQL tokens and the IdP client secret never reach the browser.
 */

import type { CellLike } from './cells';
import { isRecord } from './utils';

const BASE = '/v3/textql';

export type ChatSummary = {
	id: string;
	summary: string | null;
	updated_at: string | null;
	is_running: boolean;
};

/**
 * One `WatchChatEvent` as protobuf JSON. `type` names the oneof case and is
 * also the key the payload sits under, so `event[event.type]` is the payload —
 * plus the two the backend synthesises when a stream stalls or ends.
 */
export type StreamEvent = Record<string, unknown> & {
	type:
		| 'opened'
		| 'cell'
		| 'runStarted'
		| 'runComplete'
		| 'runError'
		| 'handoffPending'
		| 'heartbeat'
		| 'timeout'
		| 'streamEnded'
		| 'unknown';
	cursor?: string;
};

export async function readJson(response: Response, fallback: string): Promise<unknown> {
	const payload: unknown = await response.json().catch(() => undefined);
	if (response.ok) return payload;
	const detail =
		payload && typeof payload === 'object' && 'detail' in payload
			? String((payload as { detail: unknown }).detail)
			: '';
	throw new Error(detail || fallback);
}

export async function listChats(limit = 30): Promise<ChatSummary[]> {
	const response = await fetch(`${BASE}/chats?limit=${limit}`);
	const payload = (await readJson(response, 'Unable to load chats.')) as {
		chats?: ChatSummary[];
	};
	return payload.chats ?? [];
}

/** Replayed cells, in the same protobuf JSON the stream sends. */
export async function getHistory(chatId: string): Promise<CellLike[]> {
	const response = await fetch(
		`${BASE}/chats/${encodeURIComponent(chatId)}/history?all_pages=true`
	);
	const payload = (await readJson(response, 'Unable to load this chat.')) as {
		cells?: CellLike[];
	};
	return payload.cells ?? [];
}

export async function createChat(options: {
	model?: string;
	connectorIds: number[];
}): Promise<string> {
	const response = await fetch(`${BASE}/chats`, {
		method: 'POST',
		headers: { 'content-type': 'application/json' },
		body: JSON.stringify({
			model: options.model,
			connector_ids: options.connectorIds,
			sql_enabled: true,
			python_enabled: true
		})
	});
	const payload = (await readJson(response, 'Unable to create a chat.')) as { chat_id: string };
	return payload.chat_id;
}

/** Approve or reject a halted cell, releasing the run it parked. */
export async function resolveCell(
	cellId: string,
	kind: 'ontology' | 'context_prompt',
	action: 'approve' | 'reject'
): Promise<void> {
	const response = await fetch(`${BASE}/cells/${encodeURIComponent(cellId)}/resolve`, {
		method: 'POST',
		headers: { 'content-type': 'application/json' },
		body: JSON.stringify({ kind, action })
	});
	await readJson(response, `Unable to ${action} this change.`);
}

/** The signed-in user's TextQL member, used for message attribution. */
export type AppConfig = {
	email: string | null;
	agentId: string | null;
	agentName: string | null;
	agentProfileImageUrl: string | null;
	model: string | null;
	uploadsEnabled: boolean;
};

export async function getConfig(): Promise<AppConfig> {
	const response = await fetch(`${BASE}/config`);
	const payload = (await readJson(response, 'Unable to read config.')) as {
		email?: string | null;
		agent_id?: string | null;
		agent_name?: string | null;
		agent_profile_image_url?: string | null;
		model?: string | null;
		uploads_enabled?: boolean;
	};
	const email =
		typeof payload.email === 'string' && payload.email.trim() ? payload.email.trim() : null;
	return {
		email,
		agentId: payload.agent_id ?? null,
		agentName: payload.agent_name ?? null,
		agentProfileImageUrl: payload.agent_profile_image_url ?? null,
		model: payload.model ?? null,
		uploadsEnabled: payload.uploads_enabled === true
	};
}

/**
 * The models the role key may start a chat on, from TextQL's WhoAmI. They come
 * from the assumed roles and the org's enabled models, not the member's other roles.
 */
export type AvailableModels = {
	models: string[];
	defaultModel: string | null;
};

export async function getModels(): Promise<AvailableModels> {
	const response = await fetch(`${BASE}/models`);
	const payload = (await readJson(response, 'Unable to read models.')) as {
		models?: unknown;
		default_model?: string | null;
	};
	const models = Array.isArray(payload.models)
		? payload.models.filter((model): model is string => typeof model === 'string')
		: [];
	return { models, defaultModel: payload.default_model ?? null };
}

export type ChatFile = {
	id: string;
	name: string;
	status: string;
	error?: string;
	cell_id: string;
	cell: CellLike;
};

export async function listChatFiles(chatId: string, signal?: AbortSignal): Promise<ChatFile[]> {
	const response = await fetch(`${BASE}/chats/${encodeURIComponent(chatId)}/files`, { signal });
	const payload = (await readJson(response, 'Unable to load attached files.')) as {
		files: ChatFile[];
	};
	return payload.files;
}

export type UploadedFile = { id: string; name: string; status: 'uploaded' };

export async function uploadChatFile(file: File, signal?: AbortSignal): Promise<UploadedFile> {
	const body = new FormData();
	body.append('file', file);
	const response = await fetch(`${BASE}/files`, { method: 'POST', body, signal });
	const payload = (await readJson(response, 'Unable to upload this file.')) as { file: UploadedFile };
	return payload.file;
}

export async function attachChatFile(
	chatId: string,
	datasetId: string,
	signal?: AbortSignal
): Promise<ChatFile> {
	const response = await fetch(`${BASE}/chats/${encodeURIComponent(chatId)}/files/attach`, {
		method: 'POST',
		headers: { 'content-type': 'application/json' },
		body: JSON.stringify({ dataset_id: datasetId }),
		signal
	});
	const payload = (await readJson(response, 'Unable to prepare this file.')) as { file: ChatFile };
	return payload.file;
}

/**
 * Client-side close only: the chat stays on the server and the same `chat_id`
 * can be resumed. Rejects if the request fails, so callers that show the
 * outcome can roll back; fire-and-forget callers should `.catch()`.
 */
export async function closeChat(chatId: string): Promise<void> {
	const response = await fetch(`${BASE}/chats/${encodeURIComponent(chatId)}`, {
		method: 'DELETE'
	});
	await readJson(response, 'Unable to close this chat.');
}

export type ConnectorSummary = { id: number; name: string; type: string };

export async function listConnectors(): Promise<ConnectorSummary[]> {
	const response = await fetch(`${BASE}/connectors`);
	const payload = await readJson(response, 'Unable to load connectors.');
	if (!isRecord(payload) || !Array.isArray(payload.connectors)) {
		throw new Error('Unable to load connectors.');
	}
	return payload.connectors.filter(
		(item): item is ConnectorSummary =>
			isRecord(item) &&
			typeof item.id === 'number' &&
			typeof item.name === 'string' &&
			typeof item.type === 'string'
	);
}

/** Answers (or dismisses) a questions cell, resuming the paused run. */
export async function submitQuestions(
	cellId: string,
	action: 'submit' | 'dismiss',
	answers: unknown[]
): Promise<void> {
	const response = await fetch(`${BASE}/questions`, {
		method: 'POST',
		headers: { 'content-type': 'application/json' },
		body: JSON.stringify({ action, cellId, answers })
	});
	await readJson(response, 'Failed to send answers.');
}

/**
 * Send a turn and read the run back as SSE.
 *
 * `latestCellId` is the previous turn's `finalCellId`: the server replays a
 * chat from the beginning otherwise, so without it every turn re-sends the
 * whole conversation. The send itself returns before the run produces
 * anything, which is why the reply arrives on this stream rather than in a
 * response body.
 */
export async function sendMessage(
	chatId: string,
	options: {
		message: string;
		latestCellId?: string;
		steering?: boolean;
		signal?: AbortSignal;
		onEvent: (event: StreamEvent) => void;
	}
): Promise<void> {
	const response = await fetch(`${BASE}/chats/${encodeURIComponent(chatId)}/send`, {
		method: 'POST',
		headers: { 'content-type': 'application/json' },
		signal: options.signal,
		body: JSON.stringify({
			message: options.message,
			steering: options.steering ?? false,
			stream: true,
			latest_cell_id: options.latestCellId ?? ''
		})
	});

	if (!response.ok || !response.body) {
		await readJson(response, 'Unable to send this message.');
		throw new Error('The server returned no stream.');
	}

	await pumpSse(response.body, options.onEvent, options.signal);
}

/** Re-attach to a parked run after OAuth / questions — unlike /send, this does not stop on runComplete. */
export async function watchChat(
	chatId: string,
	options: {
		latestCellId?: string;
		signal?: AbortSignal;
		onEvent: (event: StreamEvent) => void;
	}
): Promise<void> {
	const params = new URLSearchParams();
	if (options.latestCellId) params.set('latest_cell_id', options.latestCellId);
	const query = params.toString();
	const response = await fetch(
		`${BASE}/chats/${encodeURIComponent(chatId)}/watch${query ? `?${query}` : ''}`,
		{ signal: options.signal }
	);
	if (!response.ok || !response.body) {
		await readJson(response, 'Unable to watch this chat.');
		throw new Error('The server returned no stream.');
	}
	await pumpSse(response.body, options.onEvent, options.signal);
}

/** Read an SSE body: frames are blank-line separated, payloads on `data:`. */
export async function pumpSse(
	body: ReadableStream<Uint8Array>,
	onEvent: (event: StreamEvent) => void,
	signal?: AbortSignal
): Promise<void> {
	const reader = body.getReader();
	const decoder = new TextDecoder();
	let buffer = '';

	while (true) {
		const { done, value } = await reader.read();
		if (signal?.aborted) return;
		if (value) buffer += decoder.decode(value, { stream: true });
		if (done) buffer += decoder.decode();

		const frames = buffer.split('\n\n');
		buffer = frames.pop() ?? '';
		for (const frame of frames) {
			for (const line of frame.split('\n')) {
				if (!line.startsWith('data: ')) continue;
				try {
					onEvent(JSON.parse(line.slice(6)) as StreamEvent);
				} catch {
					// A frame we can't parse is not worth tearing the run down for.
				}
			}
		}

		if (done) return;
	}
}
