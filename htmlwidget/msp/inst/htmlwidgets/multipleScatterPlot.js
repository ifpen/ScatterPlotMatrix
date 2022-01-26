/* eslint-disable */
// @ts-ignore
HTMLWidgets.widget({

    name: "multipleScatterPlot",

    type: "output",

    factory: function(el, width, height) {
        function js2RIndex(index) {
            return (index !== null) ? index + 1 : index;
        }

        // @ts-ignore
        const multipleScatterPlot = new spm.MultipleScatterPlot(el.id, width, height);

        return {
            renderValue: function(config) {
                // Add a reference to the widget from the HTML element
                // @ts-ignore
                document.getElementById(multipleScatterPlot.id()).widget = this;

                // If htmlwidget is included in Shiny app, listen JavaScript messages sent from Shiny
                if (HTMLWidgets.shinyMode) {
                    ["setDistribType", "setRegressionType", "setContinuousColorScale", "setCategoricalColorScale", "setCutoffs", "changeMouseMode", "changeLegendVisibility", "setXAxis", "setYAxis", "setZAxis", "getPlotConfig"].forEach(func => {
                        Shiny.addCustomMessageHandler("multipleScatterPlot:" + func, function(message) {
                            var el = document.getElementById(message.id);
                            if (el) {
                                el.widget[func](message);
                            }
                        });
                    });

                    // Listen event sent by the multipleScatterPlot
                    const eventInputId = config.eventInputId !== null ? config.eventInputId : spm.MultipleScatterPlot.PLOT_EVENT;
                    multipleScatterPlot.on(spm.MultipleScatterPlot.PLOT_EVENT, function (event) {
                        if (event.type === spm.MultipleScatterPlot.SELECTION_EVENT) {
                            event.value.forEach(selection => {
                                selection.plotIndex = js2RIndex(selection.plotIndex);

                            })
                        }
                        // Forward 'event' to Shiny through the reactive input 'eventInputId'
                        Shiny.setInputValue(eventInputId, event, {priority: "event"});
                    });
                }

                const controlWidgets = (config.controlWidgets === null) 
                    ? !HTMLWidgets.shinyMode : 
                    config.controlWidgets;
                // @ts-ignore
                multipleScatterPlot.generate({
                    // @ts-ignore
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
                    rotateTitle : config.rotateTitle,
                    columnLabels: config.columnLabels,
                    continuousCS: config.continuousCS,
                    categoricalCS: config.categoricalCS,
                    legendVisibility: config.legendVisibility,
                    visibilityPadId: config.visibilityPadId,
                    selectionPadId: config.selectionPadId,
                    controlWidgets: controlWidgets,
                    cssRules: config.cssRules,
                    scatterPlotProperties: config.scatterPlotProperties
                });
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

            resize: function(width, height) {
                multipleScatterPlot.resize(width, height);
            }
        };
    } // End 'factory'
});
