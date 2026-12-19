/**
 * Compatibilidade entre Foundry v13 e v14.
 * No v14 as mudancas de um ActiveEffect ficam em `system.changes`, com `type` textual no lugar do `mode` numerico.
 */
export const IS_V14 = !!foundry.data.ActiveEffectTypeDataModel;

const MODE_TO_TYPE = { 0: "custom", 1: "multiply", 2: "add", 3: "downgrade", 4: "upgrade", 5: "override" };
const TYPE_TO_MODE = Object.fromEntries(Object.entries(MODE_TO_TYPE).map(([mode, type]) => [type, Number(mode)]));

/** Le as mudancas de um efeito (documento ou objeto simples) em qualquer versao. */
export function getEffectChanges(effect) {
	const changes = (IS_V14 ? effect?.system?.changes : undefined) ?? effect?.changes ?? [];
	return Array.isArray(changes) ? changes : [];
}

/** Modo numerico de uma mudanca em qualquer versao. */
export function getChangeMode(change) {
	if (IS_V14 && (change.type in TYPE_TO_MODE)) return TYPE_TO_MODE[change.type];
	return change.mode;
}

/** Tipo textual do v14 a partir do modo numerico. */
export function modeToType(mode) {
	return MODE_TO_TYPE[mode] ?? "add";
}

/** Aplica uma mudanca do motor de modificacoes a um campo de documento. */
export function applyFieldChange(doc, change, field) {
	const cls = CONFIG.ActiveEffect.documentClass;
	if (!IS_V14) return cls.applyField(doc, change, field);
	return cls.applyChangeField(doc, { ...change, type: modeToType(change.mode) }, { field });
}

/**
 * O Skyfall no v13 guardava as mudancas na raiz do efeito e deixava `system.changes` vazio.
 * A migracao do v14 descarta a raiz quando `system.changes` ja existe, mesmo vazio. Remover a lista
 * vazia faz o nucleo migrar as mudancas verdadeiras.
 */
export function rescueRootChanges(source) {
	const root = source?.changes;
	if (!Array.isArray(root) || !root.length) return source;
	if (Object.getOwnPropertyDescriptor(source, "changes")?.get) return source;
	if (Array.isArray(source.system?.changes) && !source.system.changes.length) delete source.system.changes;
	return source;
}
