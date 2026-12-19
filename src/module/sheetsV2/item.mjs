import { prepareActiveEffectCategories } from "../helpers/effects.mjs";
import { SkyfallSheetMixin } from "./base.mjs";
const { ItemSheetV2 } = foundry.applications.sheets;
const TextEditor = foundry.applications.ux.TextEditor.implementation;
export default class ItemSheetSkyfall extends SkyfallSheetMixin(ItemSheetV2) {
	/** @override */
	static DEFAULT_OPTIONS = {
		classes: ["skyfall", "item", "standard-form"],
		position: { width: 520, height: "auto" },
		window: {
			resizable: true,
			controls: [
				{
					action: "promptBenefitsDialog",
					icon: "fa-solid fa-box-open",
					label: "SKYFALL2.BenefitPl",
					ownership: "OWNER"
				},
			]
		},
		form: {
			handler: this.#onSubmitDocumentForm,
			submitOnChange: true,
		},
		actions: {
			heritageTab: ItemSheetSkyfall.#heritageTab,
			addSigil: ItemSheetSkyfall.#addSigil,
			infuse: ItemSheetSkyfall.#infuse,
			deleteSigil: ItemSheetSkyfall.#deleteSigil,
			promptBenefitsDialog: ItemSheetSkyfall.#promptBenefitsDialog,
		}
	};

	/** @override */
	static PARTS = {
		header: {
			template: "systems/skyfall/templates/v2/item/header.hbs"
		},
		tabs: {
			template: "templates/generic/tab-navigation.hbs"
		},
		description: {
			template: "systems/skyfall/templates/v2/item/description.hbs",
			scrollable: [""],
		},
		traits: {
			template: "systems/skyfall/templates/v2/item/traits.hbs",
			templates: [
				"systems/skyfall/templates/v2/item/item-roll.hbs"
			],
			scrollable: [""],
		},
		upgrades: {
			template: "systems/skyfall/templates/v2/item/item-upgrades.hbs",
			scrollable: [""],
		},
		heritage: {
			template: "systems/skyfall/templates/v2/item/heritage.hbs",
			deprecate: true,
		},
		abilities: {
			template: "systems/skyfall/templates/v2/item/abilities.hbs",
			deprecate: true,
		},
		features: {
			template: "systems/skyfall/templates/v2/item/features.hbs",
			deprecate: true,
		},
		feats: {
			template: "systems/skyfall/templates/v2/item/feats.hbs",
			scrollable: [""],
		},
		benefits: {
			template: "systems/skyfall/templates/v2/item/benefits.hbs",
			templates: [
				"systems/skyfall/templates/v2/item/benefits-list.hbs",
				"systems/skyfall/templates/v2/item/benefits/grant.hbs",
			],
			scrollable: ["", ".scrollable"]
		},
		effects: {
			template: "systems/skyfall/templates/v2/shared/effects.hbs",
			scrollable: [""],
		},
	};

	/** @override */
	static TABS = {
		description: { id: "description", group: "primary", label: "SKYFALL.DESCRIPTION", cssClass: 'active' },
		traits: { id: "traits", group: "primary", label: "SKYFALL.ITEM.LEGACY.TRAITS" },
		upgrades: { id: "upgrades", group: "primary", label: "SKYFALL.TAB.UPGRADES" },
		features: { id: "features", group: "primary", label: "SKYFALL.ITEM.LEGACY.FEATURES" },
		heritage: { id: "heritage", group: "primary", label: "SKYFALL.ITEM.LEGACY.HERITAGE" },
		benefits: { id: "benefits", group: "primary", label: "SKYFALL2.BenefitPl" },
		abilities: { id: "abilities", group: "primary", label: "TYPES.Item.abilityPl" },
		feats: { id: "feats", group: "primary", label: "SKYFALL.ITEM.FEATS" },
		effects: { id: "effects", group: "primary", label: "SKYFALL.TAB.EFFECTS" },
	};

	/** @override */
	tabGroups = {
		primary: "description",
	};

	/**
	 * Utility method for _prepareContext to create the tab navigation.
	 * @returns {object}
	 */
	#getTabs() {
		return Object.values(this.constructor.TABS).reduce((acc, v) => {
			if (!this.tabs.includes(v.id)) return acc;
			const isActive = this.tabGroups[v.group] === v.id;
			acc[v.id] = {
				...v,
				active: isActive,
				cssClass: isActive ? "item active" : "item",
				tabCssClass: isActive ? "tab scrollable active" : "tab scrollable"
			};
			return acc;
		}, {});
	}

	/** @override */
	_configureRenderOptions(options) {
		super._configureRenderOptions(options);
		if (this.document.limited) return;
		if (this.document.system._typeOptions) {
			const { sheet } = this.document.system._typeOptions;

			options.parts = sheet.parts;
			this.tabs = sheet.tabs;
			if (this.document.type == 'class' && this.tabGroups.primary == 'description') {
				this.tabGroups.primary = 'traits';
			}
			return;
		}
		switch (this.document.type) {
			case 'loot':
			case 'weapon':
			case 'armor':
			case 'clothing':
			case 'consumable':
			case 'equipment':
				options.parts = [
					"header", "tabs", "description", "traits", "upgrades", "effects"
				];
				this.tabs = [
					"description", "traits", "upgrades", "effects"
				];
				break;
			case 'heritage':
				options.parts = [
					"header", "tabs", "description", "benefits", "effects"
				];
				this.tabs = ["description", "benefits", "effects"];
				break;
			case 'background':
				options.parts = [
					"header", "tabs", "description", "benefits", "effects"
				];
				this.tabs = ["description", "benefits", "effects"];
				break;
			case 'class':
				options.parts = [
					"header", "tabs", "traits", "features", "feats", "benefits", "effects"
				];
				this.tabs = ["traits", "features", "feats", "benefits", "effects"];
				this.tabGroups.primary = 'benefits';
				break;
			case 'curse':
			case 'path':
				options.parts = [
					"header", "tabs", "description", "features", "benefits", "feats", "effects"
				];
				this.tabs = ["description", "features", "feats", "benefits", "effects"];
				break;
			case 'feature':
			case 'feat':
				options.parts = [
					"header", "tabs", "description", "benefits", "feats", "effects"
				];
				this.tabs = ["description", "feats", "benefits", "effects"];
				break;
			case 'facility':
			case 'seal':
				options.parts = [
					"header", "tabs", "description", "effects"
				];
				this.tabs = ["description", "effects"];
				break;
		}
	}

	heritage;
	/* ---------------------------------------- */
	/* DRAG AND DROP HANDLERS                   */
	/* ---------------------------------------- */

	_parseDropFolder(uuid, itemType) {
		const folder = fromUuidSync(uuid);
		if (!folder?.contents) return [];
		if (!folder.contents.every(i => i.type == itemType)) {
			ui.notifications.error("SKYFALL2.NOTIFICATION.FolderItemsSameType", { localize: true });
			return [];
		}
		return folder.contents.map(i => i.uuid);
	}

	_isDropBenefits(fieldPath) {
		const benefits = [
			'system.benefits',
			'system.feats',
			'system.features', // DEPRECATE
			'system.abilities',  // DEPRECATE
		];
		return benefits.includes(fieldPath);
	}

	async _onDrop(event) {
		event.preventDefault();
		if (!this.isEditable) return;
		const target = event.target;
		const { fieldPath } = target.closest("[data-field-path]")?.dataset ?? {};
		const { itemType } = target.closest("[data-item-type]")?.dataset ?? {};

		if (fieldPath && !foundry.utils.hasProperty(this.document, fieldPath)) return;
		const items = [];
		const { type, uuid } = TextEditor.getDragEventData(event);
		if (type == "Folder") {
			items.push(...this._parseDropFolder(uuid, itemType));
		} else if (type == "Item") {
			items.push(uuid);
		} else if (type == "ActiveEffect") {
			return super._onDrop(event);
		}
		if (items.length == 0) return;

		if (this._isDropBenefits(fieldPath)) {
			const { level } = target.closest("[data-level]")?.dataset ?? {};
			await this._onDropGranted(items, fieldPath, itemType, level);
		} else if (itemType == 'sigil') {
			await this._onDropSigils(items, fieldPath);
		}
	}

	async _onDropSigils(items, fieldPath = "system.sigils") {
		if (!this.isEditable || !fieldPath) return;
		const equipmentType = this._getSigilEquipmentType();
		const current = foundry.utils.deepClone(foundry.utils.getProperty(this.document, fieldPath) ?? []);
		const installed = new Set(current.flatMap(sigil => [sigil.uuid, sigil.parentUuid]).filter(Boolean));
		const documents = (await Promise.all(items.map(uuid => fromUuid(uuid))))
			.filter(item => item?.type === "sigil");
		const compatible = documents.filter(item => item.system.equipment === equipmentType);
		const pending = new Set(installed);
		const additions = compatible.filter(item => {
			if (pending.has(item.uuid)) return false;
			pending.add(item.uuid);
			return true;
		});

		if (!compatible.length) {
			return ui.notifications.error("NOTIFICATIONS.InvalidItemSigil", { localize: true });
		}
		if (!additions.length) {
			return ui.notifications.warn("NOTIFICATIONS.DuplicatedItemSigil", { localize: true });
		}

		let created = [];
		try {
			if (this.document.isEmbedded) {
				const createData = additions.map(item => {
					const data = item.toObject();
					delete data._id;
					data.system.item = this.document.uuid;
					data.system.fragments.value = false;
					return data;
				});
				created = await this.document.actor.createEmbeddedDocuments("Item", createData);
			}

			const refs = additions.map((item, index) => ({
				uuid: item.uuid,
				parentUuid: created[index]?.uuid ?? "",
				infused: false,
			}));
			await this.document.update({ [fieldPath]: [...current, ...refs] });
		} catch (error) {
			if (created.length && this.document.actor) {
				await this.document.actor.deleteEmbeddedDocuments("Item", created.map(item => item.id));
			}
			throw error;
		}

		if (compatible.length !== documents.length) {
			ui.notifications.warn("NOTIFICATIONS.SomeInvalidItemSigils", { localize: true });
		}
	}

	async _onDropGranted(items, fieldPath, itemType, level) {
		let uuids = [];
		if (fieldPath == 'system.feats') {
			uuids = items;
		} else {
			uuids = items.map(uuid => ({ uuid: uuid, type: itemType, level: (level || 0) }));
		}
		// return;
		const updateData = {};
		updateData[fieldPath] = [
			...foundry.utils.getProperty(this.document, fieldPath),
			...uuids
		];
		await this.document.update(updateData);
	}

	/* ---------------------------------------- */
	/* Data Preparation         */
	/* ---------------------------------------- */

	/** @override */
	async _preparePartContext(partId, context) {
		const doc = this.document;
		if (partId === "upgrades" && "sigils" in this.document.system) {
			await this._getSigils(context);
		}
		switch (partId) {
			case "description":
			// context.tab = context.tabs.behaviors;
			// break;
			case "debug":
			// context.tab = context.tabs.behaviors;
			// break;
			case "effects":
			// context.tab = context.tabs.behaviors;
			// break;
			default:
				if (context.tabs[partId]) {
					context.tab = context.tabs[partId];
				}
		}
		return context;
	}

	/** @override */
	async _prepareContext(options) {
		const doc = this.document;
		const src = doc.toObject();
		const rollData = doc.getRollData();

		const enrichmentOptions = {
			secrets: doc.isOwner, async: true, relativeTo: doc, rollData: rollData
		}

		const context = {
			document: doc,
			item: doc,
			user: game.user,
			system: doc.system,
			source: src.system,
			benefits: doc.system._benefits,
			SYSTEM: SYSTEM,
			effects: prepareActiveEffectCategories(this.item.effects.filter(ef => ef.type == 'base')),
			modifications: prepareActiveEffectCategories(this.item.effects.filter(ef => ef.type == 'modification'), 'modification'),
			enriched: {
				description: await TextEditor.enrichHTML(doc.system.description.value, enrichmentOptions),
			},
			tabs: this.#getTabs(),
			isEditMode: this.isEditMode,
			isPlayMode: this.isPlayMode,
			isEditable: this.isEditable,
			isEditing: this.isEditing,
			heritage: this.heritage,
			_selOpts: {},
			_app: {
				fields: foundry.applications.fields,
				element: foundry.applications.elements,
			},
		};
		await this._getDataFields(context),
			await this._typeContext(context);
		// console.log(context);
		context.user.isDeveloper = game.user.getFlag('skyfall', 'developer');
		return context;
	}

	async itemsFromUUIDS(list) {
		list = list.features ?? list;
		const acc = [];
		for (const uuid of list) {
			const item = fromUuidSync(uuid);
			if (!item) continue;
			acc.push(item);
		}
		return acc;
	}

	async _typeContext(context) {
		// Prepare Descriptors
		if ('descriptors' in context.system) {
			await this.getDescriptors(context);
		}
		if ('features' in context.system) { // DEPRECATE
			context.features = [];
			for (const feature of this.document.system.features) {
				const item = fromUuidSync(feature.uuid);
				if (!item) continue;
				context.features.push(item);
			}
		}
		if ('featuresAdv' in context.system) { // DEPRECATE
			context.featuresAdv = [];
			for (const uuid of this.document.system.featuresAdv) {
				const item = fromUuidSync(uuid);
				if (!item) continue;
				context.featuresAdv.push(item);
			}
		}
		if ('feats' in context.system) {
			context.feats = [];
			for (const uuid of this.document.system.feats) {
				const item = fromUuidSync(uuid);
				if (!item) continue;
				context.feats.push(item);
			}
		}
		if ('abilities' in context.system) {  // DEPRECATE
			context.abilities = [];
			for (const uuid of this.document.system.abilities) {
				const item = fromUuidSync(uuid);
				if (!item) continue;
				context.abilities.push(item);
			}
		}
		// if ( 'container' in context.system )
		// TODO CONTAINER

		switch (this.document.type) {
			case 'loot':
			case 'consumable':
			case 'equipment':
				break;
			case 'weapon':
				await this._getConsume(context);
			case 'armor':
			case 'clothing':
				break;
			case 'legacy':
				context.heritages = {};
				for (const [key, heritage] of Object.entries(context.system.heritages)) {
					if (heritage.chosen) context.heritage ??= key;
					context.heritages[key] = {};
					context.heritages[key].name = heritage.name;
					context.heritages[key].chosen = heritage.chosen;
					context.heritages[key].description = heritage.description;

					const features = [...context.system.heritages[key].features];
					context.heritages[key].features = [];
					for (const uuid of features) {
						let item = fromUuidSync(uuid);
						if (!item) continue;
						context.heritages[key].features.push(item);
					}
				}
				break;
			case 'background':
				break;
			case 'class':
			case 'path':
				break;
			case 'feature':
			case 'curse':
			case 'feat':
				break;
			case 'ability':
			case 'spell':
			case 'sigil':
				// HAS ITS OWN SHEET
				break;
		}
	}
	/* ---------------------------------------- */

	async _getDataFields(context) {
		const doc = this.document;
		const schema = doc.system.schema;
		const dataFields = foundry.utils.flattenObject(doc.system.toObject());

		for (const fieldPath of Object.keys(dataFields)) {
			dataFields[fieldPath] = schema.getField(fieldPath);
			if (dataFields[fieldPath] instanceof foundry.data.fields.ArrayField) {
				const { name, element } = dataFields[fieldPath];
				if (element instanceof foundry.data.fields.SchemaField) {
					dataFields[`_${name}`] = element.fields;
				}

			} else if (dataFields[fieldPath] instanceof foundry.data.fields.HTMLField) {
				const key = fieldPath.split('.').pop();
				const html = foundry.utils.getProperty(doc.system, fieldPath);
				context.enriched[key] ??= await TextEditor.enrichHTML(html, {
					secrets: doc.isOwner, async: true, relativeTo: doc, rollData: doc.getRollData()
				});
			}
		}
		context.schema = foundry.utils.expandObject(dataFields);
	}

	async getDescriptors(context, types = []) {
		context.descriptors = context.system.descriptors.reduce((acc, key) => {
			acc[key] = true;
			return acc;
		}, {});

		context.descriptors = {};
		context._selOpts['descriptors'] = {};

		for (const [category, descriptors] of Object.entries(SYSTEM.DESCRIPTOR)) {
			if (types.length && !types.includes(category)) continue;
			for (const [id, desc] of Object.entries(descriptors)) {
				context._selOpts['descriptors'][category] ??= {};
				context._selOpts['descriptors'][category][desc.id] = {
					...desc,
					value: (context.system.descriptors.includes(desc.id))
				}
			}
			foundry.utils.mergeObject(context.descriptors, context._selOpts['descriptors'][category]);
		}
		for (const desc of context.system.descriptors) {
			if (desc in context.descriptors) continue;
			context._selOpts['descriptors']["ORIGIN"][desc] = {
				id: desc, hint: "", type: ["origin"], label: desc.toUpperCase(), value: true
			}
		}
	}


	async _getConsume(context) {
		if (!this.document.actor) return;
		const items = this.document.actor.items.filter(i => i.type == 'consumable');
		context._selOpts.ammunition = items.reduce((acc, i) => {
			acc.push({
				id: i.id,
				label: `${i.name} (${i.system.quantity})`
			});
			return acc;
		}, []);
		//context._selOpts.ammo = 
	}

	async _getSigils(context) {
		context.sigils = {
			prefix: [],
			sufix: [],
		};
		const sigils = this.document.system.sigils ?? [];
		const installedSources = new Set();
		let activeFragments = 0;
		for (const sigilData of sigils) {
			installedSources.add(sigilData.uuid);
			const activeUuid = sigilData.parentUuid || sigilData.uuid;
			const sigil = await fromUuid(activeUuid);
			if (!sigil) {
				context.sigils['prefix'].push({
					id: "",
					uuid: activeUuid,
					name: game.i18n.localize("SKYFALL2.IMBUEMENT.Unavailable"),
					label: game.i18n.localize("SKYFALL2.IMBUEMENT.Unavailable"),
					img: "icons/svg/hazard.svg",
					infused: false,
					missing: true,
					fragmentCost: 0,
				});
				continue;
			}			const type = ["prefix", "sufix"].includes(sigil.system.type) ? sigil.system.type : "prefix";
			const infused = this.document.isEmbedded ? sigil.system.fragments.value : sigilData.infused;
			const fragmentCost = Number(sigil.system.fragments.amount) || 0;
			if (infused) activeFragments += fragmentCost;
			context.sigils[type].push({
				id: sigil.id,
				uuid: sigil.uuid,
				name: sigil.name,
				label: sigil.name,
				img: sigil.img,
				infused,
				fragmentCost,
				fragmentLabel: this._getFragmentLabel(fragmentCost),
				effect: this._getPlainText(sigil.system.effect?.descriptive),
				mode: game.i18n.localize(`SKYFALL2.IMBUEMENT.${sigil.system.fragments.type === "recharge" ? "Recharge" : "Permanent"}`),
			});
		}

		const actorFragments = this.document.actor?.system?.fragments;
		context.fragmentUsage = actorFragments ? {
			value: Number(actorFragments.value) || 0,
			max: Number(actorFragments.max) || 0,
			meterMax: Math.max(Number(actorFragments.max) || 0, 1),
			remaining: Math.max((Number(actorFragments.max) || 0) - (Number(actorFragments.value) || 0), 0),
			overloaded: (Number(actorFragments.value) || 0) > (Number(actorFragments.max) || 0),
			percent: Math.min(Math.max(((Number(actorFragments.value) || 0) / Math.max(Number(actorFragments.max) || 1, 1)) * 100, 0), 100),
		} : null;
		context.imbuementSummary = {
			active: context.sigils.prefix.filter(sigil => sigil.infused).length + context.sigils.sufix.filter(sigil => sigil.infused).length,
			fragments: activeFragments,
		};
		context.sigilLibrary = await this._getSigilLibrary(installedSources);
	}

	_getSigilEquipmentType() {
		return this.document.type === "armor" && this.document.system.type === "shield"
			? "shield"
			: this.document.type;
	}

	_getFragmentLabel(amount) {
		const key = amount === 1 ? "SKYFALL2.Fragment" : "SKYFALL2.FragmentPl";
		return `${amount} ${game.i18n.localize(key)}`;
	}

	_getPlainText(value = "") {
		return String(value)
			.replace(/<[^>]*>/g, " ")
			.replace(/&nbsp;/gi, " ")
			.replace(/\s+/g, " ")
			.trim()
			.slice(0, 180);
	}

	async _getSigilLibrary(installedSources) {
		const equipmentType = this._getSigilEquipmentType();
		const entries = [];
		const seen = new Set();
		const addEntry = (entry, uuid, source) => {
			if (!uuid || seen.has(uuid) || installedSources.has(uuid)) return;
			const descriptors = entry.system?.descriptors ?? [];
			const compatibleType = entry.system?.equipment
				?? descriptors.find(key => SYSTEM.SIGILDESCRIPTOR.GEAR[key]);
			if (entry.type !== "sigil" || compatibleType !== equipmentType) return;
			seen.add(uuid);
			const amount = Number(entry.system?.fragments?.amount) || 0;
			entries.push({
				uuid,
				name: entry.name,
				img: entry.img || "icons/svg/item-bag.svg",
				type: entry.system?.type === "sufix" ? "sufix" : "prefix",
				typeLabel: game.i18n.localize(entry.system?.type === "sufix" ? "SKYFALL2.SIGIL.Sufix" : "SKYFALL2.SIGIL.Prefix"),
				fragmentLabel: this._getFragmentLabel(amount),
				mode: game.i18n.localize(`SKYFALL2.IMBUEMENT.${entry.system?.fragments?.type === "recharge" ? "Recharge" : "Permanent"}`),
				effect: this._getPlainText(entry.system?.effect?.descriptive),
				source,
			});
		};

		for (const item of game.items) {
			if (!item.testUserPermission(game.user, "OBSERVER")) continue;
			addEntry(item, item.uuid, game.i18n.localize("SKYFALL2.IMBUEMENT.WorldItems"));
		}

		const packs = game.packs.filter(pack => {
			if (pack.documentName !== "Item") return false;
			if (typeof pack.testUserPermission === "function") return pack.testUserPermission(game.user, "OBSERVER");
			return pack.visible;
		});
		for (const pack of packs) {
			try {
				const index = await pack.getIndex({
					fields: ["type", "img", "system.type", "system.descriptors", "system.fragments.amount", "system.fragments.type", "system.effect.descriptive"]
				});
				for (const entry of index) {
					addEntry(entry, `Compendium.${pack.collection}.${entry._id}`, pack.metadata.label);
				}
			} catch (error) {
				console.warn(`SKYFALL | Unable to index sigils from ${pack.collection}`, error);
			}
		}

		return entries.sort((a, b) => a.type.localeCompare(b.type) || a.name.localeCompare(b.name, game.i18n.lang));
	}

	/* ---------------------------------------- */
	/*              EVENT HANDLERS              */
	/* ---------------------------------------- */

	/** @overwrite */
	static async #onSubmitDocumentForm(event, form, formData) {

		if (formData.object["system.reload.actions"]) {
			formData.object["system.reload.actions"] = formData.object["system.reload.actions"].filter(Boolean);
		}
		const submitData = this._prepareSubmitData(event, form, formData);
		await this.document.update(submitData);
	}

	/**
	 * Handle click events to remove a particular damage formula.
	 * @param {Event} event             The initiating click event.
	 * @param {HTMLElement} target      The current target of the event listener.
	 */
	static #heritageTab(event, target) {
		this.heritage = target.dataset.heritage;
		this.render();
	}

	static async #addSigil(event, target) {
		if (!this.isEditable) return;
		const { uuid } = target.dataset;
		if (!uuid) return;
		await this._onDropSigils([uuid], "system.sigils");
	}

	/**
	 * Handle click events to infuse a sigil.
	 * @param {Event} event             The initiating click event.
	 * @param {HTMLElement} target      The current target of the event listener.
	 */
	static async #infuse(event, target) {
		if (!this.isEditable) return;
		const uuid = target.closest("[data-sigil-uuid]")?.dataset.sigilUuid;
		if (!uuid) return;
		const sigils = foundry.utils.deepClone(this.document.system.sigils ?? []);
		const reference = sigils.find(sigil => sigil.uuid === uuid || sigil.parentUuid === uuid);
		if (!reference) return;

		if (reference.parentUuid) {
			const item = await fromUuid(reference.parentUuid);
			if (!item) return ui.notifications.error("SKYFALL2.IMBUEMENT.Unavailable", { localize: true });
			await item.update({ "system.fragments.value": !item.system.fragments.value });
		} else {
			reference.infused = !reference.infused;
			await this.document.update({ "system.sigils": sigils });
		}
	}

	static async #deleteSigil(event, target) {
		if (!this.isEditable) return;
		const uuid = target.closest("[data-sigil-uuid]")?.dataset.sigilUuid;
		if (!uuid) return;
		const sigils = foundry.utils.deepClone(this.document.system.sigils ?? []);
		const deleteDocuments = [];
		const nextSigils = sigils.reduce((acc, sigil) => {
			if (sigil.uuid == uuid || sigil.parentUuid == uuid) {
				if (sigil.parentUuid) {
					const parentId = foundry.utils.parseUuid(sigil.parentUuid);
					if (parentId?.id) deleteDocuments.push(parentId.id);
				}
				return acc;
			}
			acc.push(sigil);
			return acc;
		}, []);
		await this.document.update({ "system.sigils": nextSigils });
		try {
			if (this.document.actor && deleteDocuments.length) {
				await this.document.actor.deleteEmbeddedDocuments("Item", deleteDocuments);
			}
		} catch (error) {
			await this.document.update({ "system.sigils": sigils });
			throw error;
		}
	}

	static async #promptBenefitsDialog(event, target) {
		const document = this.document;
		let { BenefitsDialog } = skyfall.applications;
		BenefitsDialog.prompt({ item: document })
	}
}