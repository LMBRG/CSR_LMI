// app.js — CSR Auditing Application mockup on real SAPUI5 1.108 controls.
// Freestyle, JS-constructed (like the production app's control tree, minus
// OData: a JSONModel stands in for ZCSR_CHECKLIST_SRV). Status changes only
// through the same "function import" chokepoints the real app calls.
sap.ui.define([
	"sap/ui/model/json/JSONModel",
	"sap/ui/model/Filter",
	"sap/ui/model/FilterOperator",
	"sap/ui/core/library",
	"sap/ui/core/Item",
	"sap/m/library",
	"sap/m/App",
	"sap/m/Page",
	"sap/m/Bar",
	"sap/m/Title",
	"sap/m/Button",
	"sap/m/OverflowToolbar",
	"sap/m/ToolbarSpacer",
	"sap/m/Label",
	"sap/m/Text",
	"sap/m/Link",
	"sap/m/ComboBox",
	"sap/m/Table",
	"sap/m/Column",
	"sap/m/ColumnListItem",
	"sap/m/ObjectIdentifier",
	"sap/m/ObjectStatus",
	"sap/m/ObjectNumber",
	"sap/m/ObjectHeader",
	"sap/m/ObjectAttribute",
	"sap/m/ProgressIndicator",
	"sap/m/Panel",
	"sap/m/VBox",
	"sap/m/HBox",
	"sap/m/TextArea",
	"sap/m/Switch",
	"sap/m/upload/UploadSet",
	"sap/m/upload/UploadSetItem",
	"sap/m/MessagePopover",
	"sap/m/MessageItem",
	"sap/m/MessageStrip",
	"sap/m/MessageToast",
	"sap/m/BusyDialog",
	"sap/m/Dialog",
	"sap/m/Select",
	"sap/m/DatePicker",
	"sap/m/List",
	"sap/m/StandardListItem",
	"sap/m/CustomListItem",
	"sap/m/GenericTile",
	"sap/m/TileContent",
	"sap/m/NumericContent"
], function (JSONModel, Filter, FilterOperator, coreLib, Item, mLib,
	App, Page, Bar, Title, Button, OverflowToolbar, ToolbarSpacer, Label, Text, Link,
	ComboBox, Table, Column, ColumnListItem, ObjectIdentifier, ObjectStatus, ObjectNumber,
	ObjectHeader, ObjectAttribute, ProgressIndicator, Panel, VBox, HBox, TextArea, Switch,
	UploadSet, UploadSetItem, MessagePopover, MessageItem, MessageStrip, MessageToast,
	BusyDialog, Dialog, Select, DatePicker, List, StandardListItem, CustomListItem,
	GenericTile, TileContent, NumericContent) {
	"use strict";

	var ValueState = coreLib.ValueState;
	var ButtonType = mLib.ButtonType;
	var oModel = new JSONModel(window.ZCSR_DATA);
	oModel.setSizeLimit(500);
	var oApp = new App("zcsrApp");
	sap.ui.getCore().setModel(oModel);

	// ---------- formatters (mirror model/formatter.js of the real app) ----------
	var fmt = {
		statusState: function (s) {
			return { IP: ValueState.Warning, SB: ValueState.Information, UR: ValueState.Information,
				RT: ValueState.Error, CP: ValueState.Success }[s] || ValueState.None;
		},
		severityState: function (s) {
			return { H: ValueState.Error, M: ValueState.Warning, L: ValueState.Information }[s] || ValueState.None;
		},
		sectionText: function (s) { return s === "P" ? "Procedures" : "Instructions / Notes"; }
	};

	function navTo(sPageId) { oApp.to(sPageId); }

	function headerBar(sTitle) {
		return new Bar({
			contentLeft: [new Title({ text: sTitle, level: "H2" })],
			contentRight: [
				new Button({ text: "Worklist", press: function () { navTo("pageWorklist"); } }),
				new Button({ text: "Review Queue", press: function () { buildReviewQueue(); navTo("pageReview"); } }),
				new Button({ text: "Admin", press: function () { buildAdmin(); navTo("pageAdmin"); } }),
				new Button({ text: "Catalog", press: function () { buildCatalog(); navTo("pageCatalog"); } })
			]
		});
	}

	// =========================================================== WORKLIST
	var oSegFilter = new ComboBox({
		width: "14rem",
		placeholder: "Market Segment",
		enabled: false,
		selectionChange: applyFilters,
		items: {
			path: "/MarketSegs",
			template: new Item({ key: "{MarketSeg}", text: "{MarketSeg} — {Description}" })
		}
	});
	var oLobFilter = new ComboBox({
		width: "12rem",
		placeholder: "LOB",
		selectionChange: function (oEvent) {
			var sLob = oEvent.getSource().getSelectedKey();
			oSegFilter.setSelectedKey("");
			oSegFilter.setEnabled(!!sLob);
			oSegFilter.getBinding("items").filter(sLob ? [new Filter("Lob", FilterOperator.EQ, sLob)] : []);
			applyFilters();
		},
		items: {
			path: "/Lobs",
			template: new Item({ key: "{Lob}", text: "{Lob} — {Description}" })
		}
	});

	var oWorklistTable = new Table({
		growing: true,
		growingThreshold: 25,
		columns: [
			new Column({ header: new Text({ text: "Type" }) }),
			new Column({ header: new Text({ text: "LOB" }) }),
			new Column({ header: new Text({ text: "Segment" }) }),
			new Column({ header: new Text({ text: "Period" }) }),
			new Column({ header: new Text({ text: "Analyst" }), minScreenWidth: "Tablet", demandPopin: true }),
			new Column({ header: new Text({ text: "Due" }), minScreenWidth: "Tablet", demandPopin: true }),
			new Column({ header: new Text({ text: "Progress" }), minScreenWidth: "Desktop", demandPopin: true }),
			new Column({ header: new Text({ text: "AI Flags" }), hAlign: "End", minScreenWidth: "Desktop", demandPopin: true }),
			new Column({ header: new Text({ text: "Status" }), hAlign: "End" })
		],
		items: {
			path: "/Checklists",
			template: new ColumnListItem({
				type: "Navigation",
				press: function (oEvent) {
					var oCtx = oEvent.getSource().getBindingContext();
					openDetail(oCtx.getPath(), "edit");
				},
				cells: [
					new ObjectIdentifier({ title: "{ChktypeText}" }),
					new Text({ text: "{Lob}" }),
					new Text({ text: "{SegText}" }),
					new Text({ text: "{PeriodYear}/Q{PeriodQtr}" }),
					new Text({ text: "{Analyst}" }),
					new Text({ text: "{DueDate}" }),
					new ProgressIndicator({
						percentValue: "{CompletionPct}",
						displayValue: "{CompletionPct}%",
						state: ValueState.None,
						height: "1.25rem"
					}),
					new ObjectNumber({
						number: "{AiFlagCount}",
						state: { path: "AiFlagCount", formatter: function (n) { return n > 0 ? ValueState.Warning : ValueState.None; } }
					}),
					new ObjectStatus({ text: "{StatusText}", state: { path: "Status", formatter: fmt.statusState } })
				]
			})
		}
	});

	function applyFilters() {
		var aFilters = [];
		if (oLobFilter.getSelectedKey()) { aFilters.push(new Filter("Lob", FilterOperator.EQ, oLobFilter.getSelectedKey())); }
		if (oSegFilter.getSelectedKey()) { aFilters.push(new Filter("MarketSeg", FilterOperator.EQ, oSegFilter.getSelectedKey())); }
		oWorklistTable.getBinding("items").filter(aFilters);
	}

	function kpiTile(sHeader, fnValue, sState) {
		var oNum = new NumericContent({ withMargin: false });
		var oTile = new GenericTile({
			header: sHeader,
			frameType: "OneByOne",
			tileContent: [new TileContent({ content: oNum })]
		});
		oTile.data("refresh", function () {
			var v = fnValue(oModel.getProperty("/Checklists"));
			oNum.setValue(String(v));
			oNum.setValueColor(sState || "Neutral");
		});
		return oTile;
	}
	var aKpis = [
		kpiTile("Open", function (a) { return a.filter(function (c) { return ["NS", "IP", "RT"].indexOf(c.Status) > -1; }).length; }, "Critical"),
		kpiTile("Submitted", function (a) { return a.filter(function (c) { return c.Status === "SB"; }).length; }, "Neutral"),
		kpiTile("Under Review", function (a) { return a.filter(function (c) { return c.Status === "UR"; }).length; }, "Neutral"),
		kpiTile("Completed", function (a) { return a.filter(function (c) { return c.Status === "CP"; }).length; }, "Good")
	];
	function refreshKpis() { aKpis.forEach(function (t) { t.data("refresh")(); }); }

	var oPageWorklist = new Page("pageWorklist", {
		customHeader: headerBar("CSR Auditing — My Checklists"),
		subHeader: new OverflowToolbar({
			content: [
				new Label({ text: "LOB", labelFor: oLobFilter }), oLobFilter,
				new Label({ text: "Market Segment", labelFor: oSegFilter }), oSegFilter,
				new ToolbarSpacer(),
				new Button({
					text: "Clear",
					type: ButtonType.Transparent,
					press: function () {
						oLobFilter.setSelectedKey(""); oSegFilter.setSelectedKey(""); oSegFilter.setEnabled(false);
						oSegFilter.getBinding("items").filter([]);
						oWorklistTable.getBinding("items").filter([]);
					}
				})
			]
		}),
		content: [
			new HBox({ items: aKpis, renderType: "Bare" }).addStyleClass("zcsrKpis sapUiSmallMargin"),
			oWorklistTable
		],
		footer: new OverflowToolbar({
			content: [new Text({ text: "Interactive design mockup — SAPUI5 1.108 · illustrative data" }), new ToolbarSpacer()]
		})
	});
	oApp.addPage(oPageWorklist);

	// =========================================================== DETAIL
	var oPageDetail = new Page("pageDetail", { showNavButton: true });
	oApp.addPage(oPageDetail);
	var iAutosaveTimer = null;
	var sDetailMode = "edit";
	oPageDetail.attachNavButtonPress(function () { navTo(sDetailMode === "review" ? "pageReview" : "pageWorklist"); });

	function openDetail(sPath, sMode) {
		var oCl = oModel.getProperty(sPath);
		var bEditable = sMode === "edit" && ["NS", "IP", "RT"].indexOf(oCl.Status) > -1;
		var aErrorTargets = {};
		sDetailMode = sMode;

		// footer autosave hint — re-created each render because destroyFooter() destroys it
		var oAutosaveText = new Text({ text: "" });
		function pulseAutosave() {
			if (iAutosaveTimer) { clearTimeout(iAutosaveTimer); }
			iAutosaveTimer = setTimeout(function () {
				if (oAutosaveText.bIsDestroyed) { return; }
				var d = new Date();
				var pad = function (n) { return (n < 10 ? "0" : "") + n; };
				oAutosaveText.setText("Draft autosaved " + pad(d.getHours()) + ":" + pad(d.getMinutes()) + ":" + pad(d.getSeconds()));
			}, 2000);
		}

		oPageDetail.destroyContent();
		oPageDetail.destroyCustomHeader();
		oPageDetail.destroyFooter();
		oPageDetail.setCustomHeader(headerBar(sMode === "review" ? "CSR Auditing — Review" : "CSR Auditing — Checklist"));

		// Object header
		oPageDetail.addContent(new ObjectHeader({
			title: oCl.ChktypeText + " · " + oCl.Lob + " · " + (oCl.SegText || "—"),
			number: oCl.CompletionPct + "%",
			attributes: [
				new ObjectAttribute({ title: "Period", text: oCl.PeriodYear + "/Q" + oCl.PeriodQtr }),
				new ObjectAttribute({ title: "Analyst", text: oCl.Analyst }),
				new ObjectAttribute({ title: "Due", text: oCl.DueDate }),
				new ObjectAttribute({ title: "Catalog Version", text: oCl.CatalogVers })
			],
			statuses: [
				new ObjectStatus({ text: oCl.StatusText, state: fmt.statusState(oCl.Status) }),
				new ObjectStatus({ text: "AI flags: " + oCl.AiFlagCount, state: oCl.AiFlagCount > 0 ? ValueState.Warning : ValueState.None })
			]
		}));

		// Returned banner
		if (oCl.Status === "RT" && oCl.ReturnNote) {
			oPageDetail.addContent(new MessageStrip({
				text: "Returned by reviewer: " + oCl.ReturnNote,
				type: "Error", showIcon: true
			}).addStyleClass("sapUiSmallMargin"));
		}
		// Signed banner
		if (["SB", "UR", "CP"].indexOf(oCl.Status) > -1 && oCl.SignedBy) {
			oPageDetail.addContent(new MessageStrip({
				text: "Signed by " + oCl.SignedBy + " · " + oCl.SignedAt + " (server time)",
				type: "Success", showIcon: true
			}).addStyleClass("sapUiSmallMargin"));
		}

		// AI panel (review mode)
		if (sMode === "review" && oCl.AiFlags && oCl.AiFlags.length) {
			var oAiList = new List();
			oCl.AiFlags.forEach(function (f) {
				oAiList.addItem(new CustomListItem({
					content: [new HBox({
						alignItems: "Start",
						items: [
							new ObjectStatus({ text: f.SevText, state: fmt.severityState(f.Severity), inverted: true })
								.addStyleClass("sapUiSmallMarginEnd"),
							new Text({ text: f.QuestionId + ": " + f.Text }).setWidth("100%")
						]
					}).addStyleClass("sapUiSmallMargin")]
				}));
			});
			oPageDetail.addContent(new Panel({
				headerText: "AI pre-review findings",
				expandable: true, expanded: true,
				content: [
					new MessageStrip({ text: "Advisory only — flags never block submission and nothing is auto-approved.", type: "Information", showIcon: true }).addStyleClass("sapUiTinyMargin"),
					oAiList
				]
			}).addStyleClass("sapUiSmallMargin"));
		}

		// Instructions panel (Section I rows)
		var aInstr = oCl.Items.filter(function (i) { return i.Inptype === "C"; });
		if (aInstr.length) {
			var oInstrBox = new VBox();
			aInstr.forEach(function (i) {
				oInstrBox.addItem(new Text({ text: i.QuestionText }).addStyleClass("zcsrComment sapUiTinyMarginBottom"));
			});
			oPageDetail.addContent(new Panel({
				headerText: "Instructions / Notes (" + aInstr.length + ")",
				expandable: true,
				expanded: oCl.Status === "NS" || oCl.Status === "IP",
				content: [oInstrBox]
			}).addStyleClass("sapUiSmallMargin"));
		}

		// Procedure cards (Section P / Inptype I)
		var aResp = oCl.Items.filter(function (i) { return i.Inptype === "I"; });
		aResp.forEach(function (oItem, idx) {
			var sItemPath = sPath + "/Items/" + oCl.Items.indexOf(oItem);
			var oIndicator = new ObjectStatus({
				text: oItem.NaFlag ? "N/A" : (oItem.Response ? "Answered" : "Open"),
				state: oItem.NaFlag ? ValueState.None : (oItem.Response ? ValueState.Success : ValueState.Warning)
			});

			var oReqText = new Text({ text: oItem.QuestionText, maxLines: 3, width: "100%" });
			var oToggle = new Link({
				text: "Show more",
				press: function () {
					var bClamped = oReqText.getMaxLines() === 3;
					oReqText.setMaxLines(bClamped ? 0 : 3);
					oToggle.setText(bClamped ? "Show less" : "Show more");
				}
			});

			var oTextArea = new TextArea({
				value: oItem.Response,
				rows: 3, growing: true, width: "100%",
				editable: bEditable && !oItem.NaFlag,
				liveChange: function (oEvent) {
					oModel.setProperty(sItemPath + "/Response", oEvent.getParameter("value"));
					oEvent.getSource().setValueState(ValueState.None);
					refreshIndicator();
					pulseAutosave();
				}
			}).addStyleClass("zcsrInput");
			aErrorTargets[oItem.QuestionId] = oTextArea;

			function refreshIndicator() {
				var o = oModel.getProperty(sItemPath);
				oIndicator.setText(o.NaFlag ? "N/A" : (o.Response ? "Answered" : "Open"));
				oIndicator.setState(o.NaFlag ? ValueState.None : (o.Response ? ValueState.Success : ValueState.Warning));
			}

			var aCardContent = [
				oReqText, oToggle
			];
			if (oItem.ExampleText) {
				aCardContent.push(new Panel({
					headerText: "Example",
					expandable: true, expanded: false,
					content: [new Text({ text: oItem.ExampleText })]
				}).addStyleClass("sapUiTinyMarginTop"));
			}
			aCardContent.push(new Label({
				text: "Description of Procedures Performed",
				required: oItem.RespRequired, labelFor: oTextArea
			}).addStyleClass("sapUiTinyMarginTop"));
			aCardContent.push(oTextArea);

			if (oItem.NaAllowed) {
				var oSwitch = new Switch({
					state: oItem.NaFlag,
					customTextOn: "N/A", customTextOff: " ",
					enabled: bEditable,
					change: function (oEvent) {
						var bOn = oEvent.getParameter("state");
						oModel.setProperty(sItemPath + "/NaFlag", bOn);
						if (bOn) { oModel.setProperty(sItemPath + "/Response", ""); oTextArea.setValue(""); }
						oTextArea.setEditable(bEditable && !bOn);
						oTextArea.setValueState(ValueState.None);
						refreshIndicator();
						pulseAutosave();
					}
				});
				aCardContent.push(new HBox({
					alignItems: "Center",
					items: [new Label({ text: "Not applicable:" }).addStyleClass("sapUiSmallMarginEnd"), oSwitch]
				}).addStyleClass("sapUiTinyMarginTop"));
			}

			if (oItem.AttachMode !== "N") {
				var oUpload = new UploadSet({
					instantUpload: false,
					uploadEnabled: bEditable,
					showIcons: true,
					items: {
						path: sItemPath + "/Attachments",
						templateShareable: false,
						template: new UploadSetItem({
							fileName: "{FileName}",
							visibleEdit: false,
							visibleRemove: bEditable
						})
					},
					afterItemAdded: function (oEvent) {
						var oNew = oEvent.getParameter("item");
						var aAtt = (oModel.getProperty(sItemPath + "/Attachments") || []).slice();
						aAtt.push({ FileName: oNew.getFileName() });
						oModel.setProperty(sItemPath + "/Attachments", aAtt);
						oUpload.removeIncompleteItem(oNew);
						MessageToast.show("Attached (demo — stored in memory)");
					}
				});
				aCardContent.push(new VBox({
					items: [
						new Label({ text: oItem.AttachMode === "R" ? "Required evidence" : "Optional Attachments" }),
						oUpload
					]
				}).addStyleClass("zcsrAttach sapUiTinyMarginTop"));
			}

			oPageDetail.addContent(new Panel({
				headerToolbar: new OverflowToolbar({
					content: [
						new Title({ text: (idx + 1) + " · " + (oItem.Title || oItem.QuestionId) }),
						new ToolbarSpacer(),
						oIndicator
					]
				}),
				content: [new VBox({ items: aCardContent }).addStyleClass("sapUiSmallMargin")]
			}).addStyleClass("zcsrCard sapUiSmallMarginBeginEnd"));
		});

		// Footer
		var oMsgPopover = new MessagePopover({ items: [] });
		var oMsgButton = new Button({
			icon: "sap-icon://message-popup",
			visible: false,
			type: ButtonType.Negative,
			press: function () { oMsgPopover.openBy(oMsgButton); }
		});

		var aFooter = [oMsgButton, new ToolbarSpacer(), oAutosaveText];
		if (sMode === "edit" && bEditable) {
			aFooter.push(new Button({
				text: "Sign & Submit",
				type: ButtonType.Emphasized,
				press: function () {
					// client mirror of ZCL_CSR_VALIDATION — full failure list
					var aErrors = [];
					oModel.getProperty(sPath + "/Items").forEach(function (i) {
						if (i.Inptype !== "I") { return; }
						var bSatisfied = !!i.Response || (i.NaAllowed && i.NaFlag);
						if (i.RespRequired && !bSatisfied) {
							aErrors.push({ type: "Error", title: "Response required: " + i.Title, subtitle: i.QuestionId, qid: i.QuestionId });
						}
						if (i.AttachMode === "R" && (!i.Attachments || !i.Attachments.length)) {
							aErrors.push({ type: "Error", title: "Required evidence missing: " + i.Title, subtitle: i.QuestionId, qid: i.QuestionId });
						}
					});
					oMsgPopover.destroyItems();
					if (aErrors.length) {
						aErrors.forEach(function (e) {
							oMsgPopover.addItem(new MessageItem({
								type: e.type, title: e.title, subtitle: e.subtitle,
								activeTitle: true
							}));
							var oCtl = aErrorTargets[e.qid];
							if (oCtl) { oCtl.setValueState(ValueState.Error); oCtl.setValueStateText(e.title); }
						});
						oMsgPopover.attachItemSelect(function (oEvent) {
							var sQid = oEvent.getParameter("item").getSubtitle();
							var oCtl = aErrorTargets[sQid];
							if (oCtl && oCtl.getDomRef()) { oCtl.getDomRef().scrollIntoView({ behavior: "smooth", block: "center" }); }
						});
						oMsgButton.setVisible(true).setText(String(aErrors.length));
						// the badge button may not be rendered yet in this tick — open after rendering
						setTimeout(function () { oMsgPopover.openBy(oMsgButton); }, 250);
						return;
					}
					// success — the real app calls the SubmitChecklist function import here
					var oBusy = new BusyDialog({ text: "Signing and submitting…" });
					oBusy.open();
					setTimeout(function () {
						oBusy.close();
						var d = new Date();
						oModel.setProperty(sPath + "/Status", "SB");
						oModel.setProperty(sPath + "/StatusText", "Submitted");
						oModel.setProperty(sPath + "/SignedBy", oCl.Analyst);
						oModel.setProperty(sPath + "/SignedAt", "Dec 23, 2026 " + d.toTimeString().slice(0, 5));
						oModel.setProperty(sPath + "/CompletionPct", 100);
						MessageToast.show("Checklist signed and submitted");
						refreshKpis();
						openDetail(sPath, "edit"); // re-render locked
					}, 1100);
				}
			}));
		}
		if (sMode === "review" && oCl.Status !== "CP" && oCl.Status !== "RT") {
			aFooter.push(new Button({
				text: "Return to Analyst",
				type: ButtonType.Reject,
				press: function () {
					var oNotes = new TextArea({ rows: 4, width: "100%", placeholder: "Review notes — required; the analyst sees them" });
					var oDlg = new Dialog({
						title: "Return to Analyst",
						contentWidth: "28rem",
						content: [new VBox({ items: [oNotes] }).addStyleClass("sapUiSmallMargin")],
						beginButton: new Button({
							text: "Return", type: ButtonType.Reject,
							press: function () {
								if (!oNotes.getValue().trim()) { oNotes.setValueState(ValueState.Error); return; }
								oModel.setProperty(sPath + "/Status", "RT");
								oModel.setProperty(sPath + "/StatusText", "Returned");
								oModel.setProperty(sPath + "/ReturnNote", oNotes.getValue().trim());
								oDlg.close();
								MessageToast.show("Returned to analyst with notes");
								refreshKpis();
								buildReviewQueue();
								navTo("pageReview");
							}
						}),
						endButton: new Button({ text: "Cancel", press: function () { oDlg.close(); } }),
						afterClose: function () { oDlg.destroy(); }
					});
					oDlg.open();
				}
			}));
			aFooter.push(new Button({
				text: "Complete Review",
				type: ButtonType.Accept,
				press: function () {
					oModel.setProperty(sPath + "/Status", "CP");
					oModel.setProperty(sPath + "/StatusText", "Completed");
					MessageToast.show("Review completed — checklist locked");
					refreshKpis();
					buildReviewQueue();
					navTo("pageReview");
				}
			}));
		}
		oPageDetail.setFooter(new OverflowToolbar({ content: aFooter }));
		navTo("pageDetail");
	}

	// =========================================================== REVIEW QUEUE
	var oReviewList = new List({ noDataText: "No checklists awaiting review." });
	var oPageReview = new Page("pageReview", {
		customHeader: headerBar("CSR Auditing — Review Queue"),
		content: [oReviewList]
	});
	oApp.addPage(oPageReview);
	function buildReviewQueue() {
		oReviewList.destroyItems();
		var aAll = oModel.getProperty("/Checklists");
		aAll.map(function (c, i) { return { c: c, i: i }; })
			.filter(function (x) { return ["SB", "UR"].indexOf(x.c.Status) > -1; })
			.sort(function (a, b) { return b.c.AiFlagCount - a.c.AiFlagCount; })
			.forEach(function (x) {
				oReviewList.addItem(new StandardListItem({
					type: "Navigation",
					title: x.c.ChktypeText + " — " + x.c.Lob + " · " + (x.c.SegText || "—") + " · " + x.c.PeriodYear + "/Q" + x.c.PeriodQtr,
					description: "Analyst: " + x.c.Analyst + (x.c.AiFlagCount ? " · AI flags: " + x.c.AiFlagCount : ""),
					info: x.c.StatusText,
					infoState: fmt.statusState(x.c.Status),
					press: function () {
						if (x.c.Status === "SB") {
							// the real app calls StartReview here
							oModel.setProperty("/Checklists/" + x.i + "/Status", "UR");
							oModel.setProperty("/Checklists/" + x.i + "/StatusText", "Under Review");
						}
						openDetail("/Checklists/" + x.i, "review");
					}
				}));
			});
	}

	// =========================================================== ADMIN
	var oAdminBox = new VBox();
	var oPageAdmin = new Page("pageAdmin", {
		customHeader: headerBar("CSR Auditing — Admin"),
		content: [oAdminBox]
	});
	oApp.addPage(oPageAdmin);
	function buildAdmin() {
		oAdminBox.destroyItems();
		var aAll = oModel.getProperty("/Checklists");
		var oCounts = {};
		aAll.forEach(function (c) { oCounts[c.StatusText] = (oCounts[c.StatusText] || 0) + 1; });
		var oTbl = new Table({
			headerToolbar: new OverflowToolbar({ content: [new Title({ text: "2026/Q3 status overview" })] }),
			columns: [new Column({ header: new Text({ text: "Status" }) }), new Column({ header: new Text({ text: "Checklists" }), hAlign: "End" })]
		});
		Object.keys(oCounts).forEach(function (k) {
			oTbl.addItem(new ColumnListItem({ cells: [new Text({ text: k }), new ObjectNumber({ number: String(oCounts[k]) })] }));
		});
		oAdminBox.addItem(oTbl);
		oAdminBox.addItem(new OverflowToolbar({
			content: [
				new Button({
					text: "Generate Q4 Instances", type: ButtonType.Emphasized,
					press: function () { MessageToast.show("GenerateInstances(CSRL, 2026, Q4) — the backend creates instances from the released catalog"); }
				}),
				new Button({
					text: "Reassign…",
					press: function () { MessageToast.show("ReassignChecklist — admin selects checklist and new analyst"); }
				})
			]
		}).addStyleClass("sapUiSmallMarginTop"));
	}

	// =========================================================== CATALOG
	var oCatalogBox = new VBox();
	var oPageCatalog = new Page("pageCatalog", {
		customHeader: headerBar("CSR Auditing — Question Catalog"),
		content: [oCatalogBox]
	});
	oApp.addPage(oPageCatalog);
	function buildCatalog() {
		oCatalogBox.destroyItems();
		oCatalogBox.addItem(new MessageStrip({
			text: "Released versions are immutable — the annual update is Copy → edit Draft → Release with a valid-from date.",
			type: "Information", showIcon: true
		}).addStyleClass("sapUiSmallMargin"));
		oModel.getProperty("/CatalogVersions").forEach(function (v) {
			var oHdr = new OverflowToolbar({
				content: [
					new Title({ text: "Version " + v.Version }),
					new ObjectStatus({
						text: v.StatusText,
						state: v.Status === "R" ? ValueState.Success : ValueState.Warning
					}).addStyleClass("sapUiSmallMarginBegin"),
					new ToolbarSpacer(),
					new Button({
						text: "Release…", visible: v.Status === "D",
						press: function () {
							var oDp = new DatePicker({ width: "12rem" });
							var oDlg = new Dialog({
								title: "Release Version " + v.Version,
								content: [new VBox({ items: [new Label({ text: "Valid from", labelFor: oDp }), oDp] }).addStyleClass("sapUiSmallMargin")],
								beginButton: new Button({
									text: "Release", type: ButtonType.Emphasized,
									press: function () {
										if (!oDp.getValue()) { oDp.setValueState(ValueState.Error); return; }
										MessageToast.show("ReleaseCatalogVersion(" + v.Version + ", " + oDp.getValue() + ") — one-way, locks all rows");
										oDlg.close();
									}
								}),
								endButton: new Button({ text: "Cancel", press: function () { oDlg.close(); } }),
								afterClose: function () { oDlg.destroy(); }
							});
							oDlg.open();
						}
					})
				]
			});
			var oQTbl = new Table({
				columns: [
					new Column({ header: new Text({ text: "ID" }) }),
					new Column({ header: new Text({ text: "Section" }) }),
					new Column({ header: new Text({ text: "Title / Text" }) }),
					new Column({ header: new Text({ text: "Resp" }), hAlign: "Center", minScreenWidth: "Tablet", demandPopin: true }),
					new Column({ header: new Text({ text: "Attach" }), hAlign: "Center", minScreenWidth: "Tablet", demandPopin: true }),
					new Column({ header: new Text({ text: "N/A" }), hAlign: "Center", minScreenWidth: "Tablet", demandPopin: true })
				]
			});
			oModel.getProperty("/Catalog").filter(function (q) { return q.Chktype === "CSRL"; }).forEach(function (q) {
				oQTbl.addItem(new ColumnListItem({
					cells: [
						new Text({ text: q.QuestionId }),
						new Text({ text: fmt.sectionText(q.Section) }),
						new Text({ text: q.Title || (q.QuestionText || "").slice(0, 60) + "…", maxLines: 1 }),
						new Text({ text: q.RespRequired ? "✓" : "—" }),
						new Text({ text: q.AttachMode }),
						new Text({ text: q.NaAllowed ? "✓" : "—" })
					]
				}));
			});
			oCatalogBox.addItem(new Panel({
				headerToolbar: oHdr,
				expandable: true,
				expanded: v.Status === "D",
				content: [oQTbl]
			}).addStyleClass("sapUiSmallMargin"));
		});
	}

	// boot
	refreshKpis();
	oApp.placeAt("content");
});
