// @ts-nocheck
import { MultipleScatterPlot } from "./multipleScatterPlot";
import { MspConfig } from "./spConst";

HTMLWidgets.widget({

    name: "multipleScatterPlot",

    type: "output",

    // eslint-disable-next-line max-lines-per-function
    factory: function(el: HTMLElement, width: number, height: number) {
        function js2RIndex(index: number | null | undefined) {
            return (typeof index === "number") ? index + 1 : index;
        }

        function r2JsIndex(index: number) {
            return (typeof index === "number") ? index - 1 : index;
        }

        const multipleScatterPlot = new MultipleScatterPlot(el.id, width, height);

        return {
            // eslint-disable-next-line max-lines-per-function
            renderValue: function(config: MspConfig) {
                // Add a reference to the widget from the HTML element
                // @ts-ignore
                document.getElementById(multipleScatterPlot.id()).widget = this;

                const controlWidgets = (config.controlWidgets === null) 
                    ? !HTMLWidgets.shinyMode : 
                    config.controlWidgets;
                multipleScatterPlot.generate({
                    data: HTMLWidgets.dataframeToD3(config.data),
                    rowLabels: config.rowLabels,
                    categorical: config.categorical,
                    inputColumns: config.inputColumns,
                    keptColumns: config.keptColumns,
                    cutoffs: config.cutoffs,
                    xAxisDim: config.xAxisDim,
                    yAxisDim: config.yAxisDim,
                    zAxisDim: config.zAxisDim,
                    visiblePlots: config.visiblePlots,
                    distribType: config.distribType,
                    regressionType: config.regressionType,
                    columnLabels: config.columnLabels,
                    continuousCS: config.continuousCS,
                    categoricalCS: config.categoricalCS,
                    mouseMode: config.mouseMode,
                    legendVisibility: config.legendVisibility,
                    visibilityPadId: config.visibilityPadId,
                    selectionPadId: config.selectionPadId,
                    controlWidgets: controlWidgets,
                    cssRules: config.cssRules,
                    plotProperties: config.plotProperties
                });

                // If htmlwidget is included in Shiny app, listen JavaScript messages sent from Shiny
                if (HTMLWidgets.shinyMode) {
                    ["setDistribType", "setRegressionType", "setContinuousColorScale", "setCategoricalColorScale", "setCutoffs", "highlightPoint", "changeMouseMode", "changeLegendVisibility", "setXAxis", "setYAxis", "setZAxis", "getPlotConfig"].forEach(func => {
                        Shiny.addCustomMessageHandler("multipleScatterPlot:" + func, function(message) {
                            const elem = document.getElementById(message.id);
                            if (elem) {
                                elem.widget[func](message);
                            }
                        });
                    });

                    // Listen event sent by the multipleScatterPlot
                    if (config.eventInputId !== null) {
                        multipleScatterPlot.on(MultipleScatterPlot.PLOT_EVENT, function(event) {
                            if (event.type === MultipleScatterPlot.SELECTION_EVENT) {
                                event.value.forEach(selection => {
                                    selection.plotIndex = js2RIndex(selection.plotIndex);
                                })
                            }
                            if (event.type === MultipleScatterPlot.POINT_CLICK_EVENT || event.type === MultipleScatterPlot.HL_POINT_EVENT) {
                                event.value.pointIndex = js2RIndex(event.value.pointIndex);
                            }
                            // Forward 'event' to Shiny through the reactive input 'eventInputId'
                            Shiny.setInputValue(config.eventInputId, event, { priority: "event" });
                        });
                      }
                }
            }, // End 'renderValue'

            setDistribType: function(params) {
                multipleScatterPlot.setDistribType(params.distribType);
            },

            setRegressionType: function(params) {
                multipleScatterPlot.setRegressionType(params.regressionType);
            },

            setContinuousColorScale: function(params) {
                multipleScatterPlot.setContinuousColorScale(params.continuousCsId);
            },

            setCategoricalColorScale: function(params) {
                multipleScatterPlot.setCategoricalColorScale(params.categoricalCsId);
            },
            
            setCutoffs: function(params) {
                multipleScatterPlot.setCutoffs(params.cutoffs);
            },

            highlightPoint: function(params) {
                multipleScatterPlot.highlightPoint(r2JsIndex(params.pointIndex), params.newValues);
            },

            changeMouseMode: function(params) {
                multipleScatterPlot.changeMouseMode(params.interactionType);
            },

            changeLegendVisibility: function(params) {
                multipleScatterPlot.changeLegendVisibility(params.visible);
            },

            setXAxis: function(params) {
                multipleScatterPlot.setXAxis(params.dim);
            },

            setYAxis: function(params) {
                multipleScatterPlot.setYAxis(params.dim);
            },

            setZAxis: function(params) {
                multipleScatterPlot.setZAxis(params.dim);
            },

            getPlotConfig: function(params) {
                if (HTMLWidgets.shinyMode) {
                    const plotConfig = multipleScatterPlot.getPlotConfig();
                    Shiny.setInputValue(params.configInputId, plotConfig, {priority: "event"});
                }
            },

            resize: function(newWidth: number, newHeight: number) {
                multipleScatterPlot.resize(newWidth, newHeight);
            }
        };
    } // End 'factory'
});
