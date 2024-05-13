// @ts-nocheck
import { ScatterPlotMatrix } from "./scatterPlotMatrix";
import { SlidersPosition, SpmConfig } from "./spConst";

HTMLWidgets.widget({

    name: "scatterPlotMatrix",

    type: "output",

    // eslint-disable-next-line max-lines-per-function
    factory: function(el: HTMLElement, width: number, height: number) {
        function js2RIndex(index: number) {
            return (typeof index === "number") ? index + 1 : index;
        }

        function r2JsIndex(index: number) {
            return (typeof index === "number") ? index - 1 : index;
        }

        const scatterPlotMatrix = new ScatterPlotMatrix(el.id, width, height);

        return {
            // eslint-disable-next-line max-lines-per-function
            renderValue: function(config: SpmConfig) {
                // Add a reference to the widget from the HTML element
                // @ts-ignore
                document.getElementById(scatterPlotMatrix.id()).widget = this;

                const controlWidgets = (config.controlWidgets === null) 
                    ? !HTMLWidgets.shinyMode : 
                    config.controlWidgets;

                const slidersPosition: SlidersPosition | null = config.slidersPosition
                    ? {}
                    : null;
                if (config.slidersPosition) {
                    if (typeof config.slidersPosition.dimCount === "number") {
                        slidersPosition!.dimCount = config.slidersPosition.dimCount
                    }
                    if (typeof config.slidersPosition.xStartingDimIndex === "number") {
                        slidersPosition!.xStartingDimIndex = r2JsIndex(config.slidersPosition.xStartingDimIndex)
                    }
                    if (typeof config.slidersPosition.yStartingDimIndex === "number") {
                        slidersPosition!.yStartingDimIndex = r2JsIndex(config.slidersPosition.yStartingDimIndex)
                    }
                }

                scatterPlotMatrix.generate({
                    data: HTMLWidgets.dataframeToD3(config.data),
                    rowLabels: config.rowLabels,
                    categorical: config.categorical,
                    inputColumns: config.inputColumns,
                    cutoffs: config.cutoffs,
                    keptColumns: config.keptColumns,
                    zAxisDim: config.zAxisDim,
                    distribType: config.distribType,
                    regressionType: config.regressionType,
                    corrPlotType: config.corrPlotType,
                    corrPlotCS: config.corrPlotCS,
                    rotateTitle : config.rotateTitle,
                    columnLabels: config.columnLabels,
                    continuousCS: config.continuousCS,
                    categoricalCS: config.categoricalCS,
                    mouseMode: config.mouseMode,
                    controlWidgets: controlWidgets,
                    cssRules: config.cssRules,
                    plotProperties: config.plotProperties,
                    slidersPosition: slidersPosition
                });

                // If htmlwidget is included in Shiny app, listen JavaScript messages sent from Shiny
                if (HTMLWidgets.shinyMode) {
                    ["setDistribType", "setRegressionType", "setCorrPlotType", "setCorrPlotCS", "setContinuousColorScale", "setCategoricalColorScale", "setCutoffs", "highlightPoint", "setKeptColumns", "changeMouseMode", "setZAxis", "getPlotConfig"].forEach(func => {
                        Shiny.addCustomMessageHandler("scatterPlotMatrix:" + func, function(message) {
                            const elem = document.getElementById(message.id);
                            if (elem) {
                                elem.widget[func](message);
                            }
                        });
                    });

                    // Listen event sent by the scatterPlotMatrix
                    if (config.eventInputId !== null) {
                        scatterPlotMatrix.on(ScatterPlotMatrix.PLOT_EVENT, function (event) {
                            // Forward 'event' to Shiny through the reactive input 'eventInputId'
                            if (event.type === ScatterPlotMatrix.POINT_CLICK_EVENT || event.type === ScatterPlotMatrix.HL_POINT_EVENT) {
                                event.value.pointIndex = js2RIndex(event.value.pointIndex);
                            }
                            Shiny.setInputValue(config.eventInputId, event, {priority: "event"});
                        });
                    }
                }
            }, // End 'renderValue'

            setDistribType: function(params) {
                scatterPlotMatrix.setDistribType(params.distribType);
            },

            setRegressionType: function(params) {
                scatterPlotMatrix.setRegressionType(params.regressionType);
            },

            setCorrPlotType: function(params) {
                scatterPlotMatrix.setCorrPlotType(params.corrPlotType);
            },

            setCorrPlotCS: function(params) {
                scatterPlotMatrix.setCorrPlotCS(params.corrPlotCsId);
            },

            setContinuousColorScale: function(params) {
                scatterPlotMatrix.setContinuousColorScale(params.continuousCsId);
            },

            setCategoricalColorScale: function(params) {
                scatterPlotMatrix.setCategoricalColorScale(params.categoricalCsId);
            },

            setCutoffs: function(params) {
                scatterPlotMatrix.setCutoffs(params.cutoffs);
            },

            highlightPoint: function(params) {
                scatterPlotMatrix.highlightPoint(r2JsIndex(params.pointIndex), params.newValues);
            },

            setKeptColumns: function(params) {
                scatterPlotMatrix.setKeptColumns(params.keptColumns);
            },

            changeMouseMode: function(params) {
                scatterPlotMatrix.changeMouseMode(params.interactionType);
            },

            setZAxis: function(params) {
                scatterPlotMatrix.setZAxis(params.dim);
            },

            getPlotConfig: function(params) {
                if (HTMLWidgets.shinyMode) {
                    const plotConfig = scatterPlotMatrix.getPlotConfig();
                    if (plotConfig.slidersPosition && typeof plotConfig.slidersPosition.xStartingDimIndex === "number") {
                        plotConfig.slidersPosition.xStartingDimIndex = js2RIndex(plotConfig.slidersPosition.xStartingDimIndex);
                    }
                    if (plotConfig.slidersPosition && typeof plotConfig.slidersPosition.yStartingDimIndex === "number") {
                        plotConfig.slidersPosition.yStartingDimIndex = js2RIndex(plotConfig.slidersPosition.yStartingDimIndex);
                    }
                    Shiny.setInputValue(params.configInputId, plotConfig, {priority: "event"});
                }
            },

            resize: function(newWidth: number, newHeight: number) {
                scatterPlotMatrix.resize(newWidth, newHeight);
            }
        };
    } // End 'factory'
});
