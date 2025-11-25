export async function chatLocal(messages) {
  const lastUser = [...messages].reverse().find(m => m.role === 'user');
  const text = lastUser?.content?.trim() || 'Say something!';

  if (/hello|hi|hey/i.test(text)) {
    return "Hey! I'm your local test bot. Ask me something!";
  }
  if (/time/i.test(text)) {
    return `Current server time: ${new Date().toISOString()}`;
  }
  return `You said: "${text}". I’m a local bot. Set LLM_PROVIDER=openai for smarter replies.`;
}
export async function chatLocal(history) {
  const lastMessage = history[history.length - 1]?.content || "";
  return `Local AI: You said "${lastMessage}"`;
}
