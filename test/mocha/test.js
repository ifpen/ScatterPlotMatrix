import { JSDOM } from "jsdom";
import { throws, equal, deepEqual, ok } from "assert";
import { stderr } from "test-console";

// *********************
// Properties definition
// *********************

async function initMtcarsJsdom() {
    return initJsdom("test/mocha/jsdom-mtcars.html");
}

async function initIrisJsdom() {
    return initJsdom("test/mocha/jsdom-iris.html");
}

async function initJsdom(htmlFile) {
    const jsdom = await JSDOM.fromFile(htmlFile, {
        resources: "usable",
        runScripts: "dangerously"
    });
    await new Promise(resolve =>
        jsdom.window.addEventListener("load", resolve)
    );
    mockCanvas(jsdom.window);
    return jsdom;
}

function mockCanvas (window) {
    window.HTMLCanvasElement.prototype.getContext = function () {
        return {
            fillRect: function() {},
            clearRect: function(){},
            getImageData: function(x, y, w, h) {
                return {
                    data: new Array(w*h*4)
                };
            },
            putImageData: function() {},
            createImageData: function(){ return []},
            setTransform: function(){},
            drawImage: function(){},
            save: function(){},
            fillText: function(){},
            restore: function(){},
            beginPath: function(){},
            moveTo: function(){},
            lineTo: function(){},
            closePath: function(){},
            stroke: function(){},
            translate: function(){},
            scale: function(){},
            rotate: function(){},
            arc: function(){},
            fill: function(){},
            measureText: function(){
                return { width: 0 };
            },
            transform: function(){},
            rect: function(){},
            clip: function(){},
        };
    }

    window.HTMLCanvasElement.prototype.toDataURL = function () {
        return "";
    }
}

// ****************
// Test Definitions
// ****************

// eslint-disable-next-line max-lines-per-function
describe("arguments", function () {
    this.timeout(0);
    
    describe("id", function () {
        describe("#wrongBindTo", args_id_wrongBindTo);
    });

    describe("data", function () {
        describe("#rowOrientedData", args_data_validData);
        describe("#notRowOrientedData", args_data_notRowOriented);
        describe("#dataWithoutLine", args_data_noLines);
    });

    describe("categorical", function () {
        describe("#acceptValidArray", args_categorical_validArray);
        describe("#notCategoricalArray", args_categorical_notAnArray);
        describe("#wrongCategoricalLength", args_categorical_wrongArrayLength);
    });

    describe("inputColumns", function () {
        describe("#acceptValidArray", args_inputColumns_validArray);
        // describe("#invalidArrayType", args_inputColumns_invalidArrayType);
        // describe("#wrongArrayLength", args_inputColumns_wrongArrayLength);
    });

    describe("keptColumns", function () {
        describe("#acceptValidArray", args_keptColumns_validArray);
        // describe("#invalidArrayType", args_keptColumns_invalidArrayType);
        // describe("#wrongArrayLength", args_keptColumns_wrongArrayLength);
    });

    // 'cutoffs' argument

    describe("zAxisDim", function () {
        describe("#acceptValidValue", args_zAxisDim_validValue);
        // describe("#fixInvalidValue", args_zAxisDim_fixInvalidValue);
    });

    // 'distribType' argument
    // 'regressionType' argument

    describe("corrPlotType", function () {
        describe("#acceptValidValue", args_corrPlotType_validValue);
        describe("#fixInvalidValue", args_corrPlotType_fixInvalidValue);
    });

    describe("corrPlotCS", function () {
        describe("#acceptValidValue", args_corrPlotCS_validValue);
        describe("#fixInvalidValue", args_corrPlotCS_fixInvalidValue);
    });

    describe("rotateTitle", function () {
        describe("#acceptTrueValue", args_rotateTitle_validTrue);
        describe("#acceptFalseValue", args_rotateTitle_validFalse);
    });

    describe("columnLabels", function () {
        describe("#acceptValidArray", args_columnLabels_validArray);
        describe("#invalidArrayType", args_columnLabels_invalidArrayType);
        // describe("#wrongArrayLength", args_columnLabels_wrongArrayLength);
    });

    describe("continuousCS", function () {
        describe("#acceptValidValue", args_continuousCS_validValue);
        describe("#fixInvalidValue", args_continuousCS_fixInvalidValue);
    });

    describe("categoricalCS", function () {
        describe("#acceptValidValue", args_categoricalCS_validValue);
        describe("#fixInvalidValue", args_categoricalCS_fixInvalidValue);
    });

    // 'cssRules' argument
    // 'plotProperties' argument
    // 'slidersPosition' argument

});

describe("API", function () {
    this.timeout(0);
    
    // 'setDistribType'
    // 'setRegressionType'

    describe("setKeptColumns", function () {
        describe("#acceptValidArray", api_keptColumns_validArray);
        describe("#acceptValidArray2", api_keptColumns_with_inputColumns);
        // describe("#invalidArrayType", args_keptColumns_invalidArrayType);
        // describe("#wrongArrayLength", args_keptColumns_wrongArrayLength);
    });

    describe("setCorrPlotType", function () {
        describe("#acceptValidValue", api_corrPlotType_validValue);
        describe("#fixInvalidValue", api_corrPlotType_fixInvalidValue);
    });

    describe("setCorrPlotCS", function () {
        describe("#acceptValidValue", api_corrPlotCS_validValue);
        describe("#fixInvalidValue", api_corrPlotCS_fixInvalidValue);
    });

    describe("setContinuousColorScale", function () {
        describe("#acceptValidValue", api_continuousCS_validValue);
        describe("#fixInvalidValue", api_continuousCS_fixInvalidValue);
    });

    describe("setCategoricalColorScale", function () {
        describe("#acceptValidValue", api_categoricalCS_validValue);
        describe("#fixInvalidValue", api_categoricalCS_fixInvalidValue);
    });

    // 'setCutoffs'
    // 'highlightPoint'
    // 'setZAxis'
});

// *****************
// Arguments section
// *****************

// *************
// 'id' argument
// *************

function args_id_wrongBindTo() {
    it("should refuse 'id' being not in dom and throw an error", async function () {
        const jsdom = await initMtcarsJsdom();
        const window = jsdom.window;
        window.eval(`
            scatterPlotMatrix = new ScatterPlotMatrix("wrongId", 1000, 1000);
        `);

        const config = {
            data: []
        }
        throws(
            () => window.scatterPlotMatrix.generate(config), 
            /Error: 'bindto' dom element not found:#wrongId/
        );
    });
}

// ***************
// 'data' argument
// ***************

function args_data_validData() {
    it("should accept a D3 friendly (row-oriented) data - mtcars", async function () {
        args_data_validData_with(await initMtcarsJsdom());
    });
    it("should accept a D3 friendly (row-oriented) data - iris", async function () {
        args_data_validData_with(await initIrisJsdom());
    });
}

function args_data_validData_with(jsdom) {
    const window = jsdom.window;
    window.eval(`
        scatterPlotMatrix = new ScatterPlotMatrix("mySPM", 1000, 1000);
    `);
    const config = {
        data: window.data
    }
    generate(window.scatterPlotMatrix, config, []);

    equal(
        window.scatterPlotMatrix.spData.sampleData.length, 
        window.data.length,
        "'scatterPlotMatrix.spData.sampleData' length should be equal to 'data' row count"
    );
}

function args_data_notRowOriented() {
    it("should refuse invalid value and throw an error", async function () {
        const jsdom = await initMtcarsJsdom();
        const window = jsdom.window;
        window.eval(`
            scatterPlotMatrix = new ScatterPlotMatrix("mySPM", 1000, 1000);
        `);

        const config = {
            data: "invalid data"
        }
        throws(
            () => window.scatterPlotMatrix.generate(config), 
            /Error: given dataset is not a D3 friendly \(row-oriented\) data/
        );
    });
}

function args_data_noLines() {
    it("should refuse data without line and throw an error", async function () {
        const jsdom = await initMtcarsJsdom();
        const window = jsdom.window;
        window.eval(`
            scatterPlotMatrix = new ScatterPlotMatrix("mySPM", 1000, 1000);
        `);

        const config = {
            data: []
        }
        throws(
            () => window.scatterPlotMatrix.generate(config), 
            /Error: given dataset contains no line/
        );
    });
}

// **********************
// 'categorical' argument
// **********************

function args_categorical_validArray() {
    it("should accept a valid list for categorical", async function () {
        const jsdom = await initMtcarsJsdom();
        const window = jsdom.window;
        window.eval(`
            scatterPlotMatrix = new ScatterPlotMatrix("mySPM", 1000, 1000);
        `);
        const categorical = [null, null, [4, 6, 8], null, null, null, null, null, [0, 1], [0, 1], [3, 4, 5], [1, 2, 3, 4, 5, 6, 7, 8]];
        const config = {
            data: window.data,
            categorical: categorical
        }
        generate(window.scatterPlotMatrix, config, []);

        equal(
            window.scatterPlotMatrix.spData.dimensions.length, 
            window.data.columns.length - 1, // 'model' column is removed
            "'scatterPlotMatrix.spData.dimensions' length should be equal to 'data' column count minus one"
        );
        for (let i = 0; i < window.scatterPlotMatrix.spData.dimensions.length; i++) {
            equal(
                window.scatterPlotMatrix.spData.columns[window.scatterPlotMatrix.spData.dimensions[i]].categories, 
                categorical[i + 1], // 'model' column is removed
                `Categorical ${i} doesn't contain the expected categories`
            );
        }
    });
}

function args_categorical_notAnArray() {
    it("should fix invalid elements and print a message", async function () {
        const jsdom = await initMtcarsJsdom();
        const window = jsdom.window;
        window.eval(`
            scatterPlotMatrix = new ScatterPlotMatrix("mySPM", 1000, 1000);
        `);

        const categorical = "invalid";
        const config = {
            data: window.data,
            categorical: categorical
        }
        generate(window.scatterPlotMatrix, config, [ "'categorical' must be an array\n" ]);

        equal(
            window.scatterPlotMatrix.spData.dimensions.length, 
            window.data.columns.length - 1, // 'model' column is removed
            "'scatterPlotMatrix.spData.dimensions' length should be equal to 'data' column count minus one"
        );

        for (let i = 0; i < window.scatterPlotMatrix.spData.dimensions.length; i++) {
            equal(
                window.scatterPlotMatrix.spData.columns[window.scatterPlotMatrix.spData.dimensions[i]].categories, 
                null,
                `Categorical ${i} is not 'null' as expected`
            );
        }
    });
}

function args_categorical_wrongArrayLength() {
    it("should fix invalid length and print a message", async function () {
        const jsdom = await initMtcarsJsdom();
        const window = jsdom.window;
        window.eval(`
            scatterPlotMatrix = new ScatterPlotMatrix("mySPM", 1000, 1000);
        `);

        const categorical = [null, [4, 6, 8], null, null, null, null, null, [0, 1], [0, 1], [3, 4, 5], [1, 2, 3, 4, 5, 6, 7, 8]];
        const config = {
            data: window.data,
            categorical: categorical
        }
        generate(window.scatterPlotMatrix, config, [ "Length of 'categorical' must be equal to the number of columns of 'data'\n" ]);

        equal(
            window.scatterPlotMatrix.spData.dimensions.length, 
            window.data.columns.length - 1, // 'model' column is removed
            "'scatterPlotMatrix.spData.dimensions' length should be equal to 'data' column count minus one"
        );

        for (let i = 0; i < window.scatterPlotMatrix.spData.dimensions.length; i++) {
            equal(
                window.scatterPlotMatrix.spData.columns[window.scatterPlotMatrix.spData.dimensions[i]].categories, 
                null,
                `Categorical ${i} is not 'null' as expected`
            );
        }
    });
}

// ***********************
// 'inputColumns' argument
// ***********************

function args_inputColumns_validArray() {
    it("should accept a valid list for inputColumns", async function () {
        const jsdom = await initMtcarsJsdom();
        const window = jsdom.window;
        window.eval(`
            scatterPlotMatrix = new ScatterPlotMatrix("mySPM", 1000, 1000);
        `);

        const inputColumns = [true, false, true, true, false, false, true, false, true, true, true, true];
        const config = {
            data: window.data,
            inputColumns: inputColumns
        }
        generate(window.scatterPlotMatrix, config, []);

        const topHeader = window.d3.select(".mspDiv")
            .selectAll(".topHeader");
        equal(
            topHeader.size(),
            window.scatterPlotMatrix.visibleDimCount,
            "The number of 'topHeader' is not as expected"
        );

        deepEqual(
            topHeader.nodes().map(function (element) {
                return window.d3.select(element).classed("input");
            }),
            inputColumns.slice(
                1, // 'model' column is removed
                window.scatterPlotMatrix.visibleDimCount + 1
            ),
            "Some 'dimension' groups doesn't have an 'input' class as expected"
        );

        deepEqual(
            topHeader.nodes().map(function (element) {
                return !window.d3.select(element).classed("output");
            }),
            inputColumns.slice(
                1, // 'model' column is removed
                window.scatterPlotMatrix.visibleDimCount + 1
            ),
            "Some 'dimension' groups doesn't have an 'output' class as expected"
        );
    });
}

// **********************
// 'keptColumns' argument
// **********************

function args_keptColumns_validArray() {
    it("should accept a valid list for keptColumns", async function () {
        const jsdom = await initIrisJsdom();
        const window = jsdom.window;
        window.eval(`
            scatterPlotMatrix = new ScatterPlotMatrix("mySPM", 1000, 1000);
        `);

        const keptColumns = [true, false, true, true, false];
        const config = {
            data: window.data,
            keptColumns: keptColumns
        }
        generate(window.scatterPlotMatrix, config, []);

        const keptDimensions = window.data.columns.filter((_dim, i) => keptColumns[i]);

        const topHeader = window.d3.select(".mspDiv")
            .selectAll(".topHeader");
        equal(
            topHeader.size(),
            window.scatterPlotMatrix.visibleDimCount,
            "The number of 'topHeader' is not as expected"
        );

        deepEqual(
            topHeader.nodes().map(function (element) {
                return window.d3.select(element).text();
            }),
            keptDimensions.slice(0, window.scatterPlotMatrix.visibleDimCount),
            "Some 'dimension' groups are not labeled as expected"
        );
    });
}

// *******************
// 'zAxisDim' argument
// *******************

function args_zAxisDim_validValue() {
    it("should accept a valid 'zAxisDim'", async function () {
        const jsdom = await initIrisJsdom();
        const window = jsdom.window;
        window.eval(`
            scatterPlotMatrix = new ScatterPlotMatrix("mySPM", 1000, 1000);
            defaultCategoricalCsId = SpConst.CATEGORIAL_CS_IDS[0]; // "Category10"
            categoricalCs = SpConst.CATEGORIAL_CS[defaultCategoricalCsId];
        `);

        const zAxisDim = window.data.columns[4]; // "variety"

        const categorical = [null, null, null, null, ["Virginica", "Versicolor", "Setosa"]];
        const config = {
            data: window.data,
            categorical: categorical,
            zAxisDim: zAxisDim
        }
        generate(window.scatterPlotMatrix, config, []);

        equal(
            zAxisDim,
            window.scatterPlotMatrix.zColumn.dim,
            `The 'zAxisDim' (${window.scatterPlotMatrix.zColumn.dim}) is not the provided one`
        );

        const zAxisHeader = window.d3.select(".mspDiv")
            .selectAll(".Header.zAxis").data().map(function (colIndex) {
                return window.data.columns[colIndex];
            });
        deepEqual(
            zAxisHeader,
            [zAxisDim, zAxisDim, zAxisDim, zAxisDim],
            `The 'zAxisHeader' (${zAxisHeader}) is not the expected one`
        );

        checkCorrelationCircleCount(window);
    });
}

// ***********************
// 'corrPlotType' argument
// ***********************

function args_corrPlotType_validValue() {
    it("should accept a valid 'corrPlotType'", async function () {
        const jsdom = await initIrisJsdom();
        const window = jsdom.window;
        window.eval(`
            scatterPlotMatrix = new ScatterPlotMatrix("mySPM", 1000, 1000);
            defaultCorrPlotCSId = SpConst.CONTINUOUS_CS_IDS[21]; // "RdBu"
            corrPlotCs = SpConst.CONTINUOUS_CS[defaultCorrPlotCSId];
        `);

        const config = {
            data: window.data,
            corrPlotType: "Text"
        }
        generate(window.scatterPlotMatrix, config, []);

        checkCorrelationTextCount(window);
        checkCorrelationTextFill(window);
    });
}

function args_corrPlotType_fixInvalidValue() {
    it("should fix invalid 'corrPlotType' and print a message", async function () {
        const jsdom = await initIrisJsdom();
        const window = jsdom.window;
        window.eval(`
            scatterPlotMatrix = new ScatterPlotMatrix("mySPM", 1000, 1000);
        `);

        const corrPlotType = "invalid";
        const defaultCorrPlotType = "Circles";

        const config = {
            data: window.data,
            corrPlotType: corrPlotType
        }
        generate(window.scatterPlotMatrix, config, [ `Unknown correlation plot type: ${corrPlotType}\n` ]);

        equal(
            defaultCorrPlotType,
            window.scatterPlotMatrix.corrPlotType,
            `The default 'corrPlotType' (${window.scatterPlotMatrix.corrPlotType}) is not as expected`
        );

        checkCircleAllCount(window);
    });
}

function checkCircleAllCount(window) {
    const circleAllCount = window.d3.selectAll(".mspDiv circle.all.corrValues").size();
    const naCount = window.d3.selectAll(".mspDiv .naCorrNumber").size();
    equal(
        circleAllCount + naCount,
        window.scatterPlotMatrix.visibleDimCount * (window.scatterPlotMatrix.visibleDimCount - 1) /2,
        `The number of correlation circles (${circleAllCount + naCount}) is not as expected`
    );
}

// *********************
// 'corrPlotCS' argument
// *********************

function args_corrPlotCS_validValue() {
    it("should accept a valid 'corrPlotCS'", async function () {
        const jsdom = await initIrisJsdom();
        const window = jsdom.window;
        window.eval(`
            scatterPlotMatrix = new ScatterPlotMatrix("mySPM", 1000, 1000);
            corrPlotCsId = SpConst.CONTINUOUS_CS_IDS[6]; // "Rainbow"
            corrPlotCs = SpConst.CONTINUOUS_CS[corrPlotCsId];
        `);

        const config = {
            data: window.data,
            corrPlotType: "Text",
            corrPlotCS: window.corrPlotCsId
        }
        generate(window.scatterPlotMatrix, config, []);

        checkCorrelationTextCount(window);
        checkCorrelationTextFill(window);
    });
}

function args_corrPlotCS_fixInvalidValue() {
    it("should fix invalid 'corrPlotCS' and print a message", async function () {
        const jsdom = await initIrisJsdom();
        const window = jsdom.window;
        window.eval(`
            scatterPlotMatrix = new ScatterPlotMatrix("mySPM", 1000, 1000);
            defaultCorrPlotCSId = SpConst.CONTINUOUS_CS_IDS[21]; // "RdBu"
            corrPlotCs = SpConst.CONTINUOUS_CS[defaultCorrPlotCSId];
        `);

        const corrPlotCsId = "invalid";

        const config = {
            data: window.data,
            corrPlotType: "Text",
            corrPlotCS: corrPlotCsId
        }
        generate(window.scatterPlotMatrix, config, [ `Unknown correlation color scale: ${corrPlotCsId}\n` ]);

        equal(
            window.defaultCorrPlotCSId,
            window.scatterPlotMatrix.corrPlotCsId,
            `The default 'corrPlotCS' (${window.scatterPlotMatrix.corrPlotCsId}) is not as expected`
        );

        checkCorrelationTextCount(window);
        checkCorrelationTextFill(window);
    });
}

function checkCorrelationTextCount(window) {
    const availableCount = window.d3.selectAll(".mspDiv .corrNumber").size();
    const naCount = window.d3.selectAll(".mspDiv .naCorrNumber").size();
    equal(
        availableCount + naCount,
        window.scatterPlotMatrix.visibleDimCount * (window.scatterPlotMatrix.visibleDimCount - 1) /2,
        `The number of correlation texts (${availableCount + naCount}) is not as expected`
    );
}

function checkCorrelationTextFill(window) {
    const availableCorrText = window.d3.selectAll(".mspDiv .corrNumber");
    const contColorScale = window.d3.scaleSequential(window.corrPlotCs)
        .domain([-1, 1]);

    availableCorrText.each(function(cv) {
        const fill = window.d3.select(this).style("fill");
        colorAssertion(
            window,
            fill,
            contColorScale(cv.value),
            `The color for text ${cv.value} is not as expected`
        );
    });
}

// **********************
// 'rotateTitle' argument
// **********************

function args_rotateTitle_validTrue() {
    it("should accept 'true' value for rotateTitle", async function () {
        const jsdom = await initIrisJsdom();
        const window = jsdom.window;
        window.eval(`
            scatterPlotMatrix = new ScatterPlotMatrix("mySPM", 1000, 1000);
        `);
        const categorical = [null, null, null, null, ["Virginica", "Versicolor", "Setosa"]];
        const config = {
            data: window.data,
            categorical: categorical,
            rotateTitle: true
        }

        generate(window.scatterPlotMatrix, config, []);

        const topHeader = window.d3.select(".mspDiv")
            .selectAll(".topHeader");
        equal(
            topHeader.size(),
            window.scatterPlotMatrix.visibleDimCount,
            "The number of 'topHeader' is not as expected"
        );

        topHeader.each(function(dim) {
            ok(
                window.d3.select(this).attr("transform").includes("rotate"), 
                `Axis '${dim}' is not inclined as expected`
            );
        });
    });
}

function args_rotateTitle_validFalse() {
    it("should accept 'false' value for rotateTitle", async function () {
        const jsdom = await initIrisJsdom();
        const window = jsdom.window;
        window.eval(`
            scatterPlotMatrix = new ScatterPlotMatrix("mySPM", 1000, 1000);
        `);
        const categorical = [null, null, null, null, ["Virginica", "Versicolor", "Setosa"]];
        const config = {
            data: window.data,
            categorical: categorical,
            rotateTitle: false
        }

        generate(window.scatterPlotMatrix, config, []);

        const topHeader = window.d3.select(".mspDiv")
            .selectAll(".topHeader");
        equal(
            topHeader.size(),
            window.scatterPlotMatrix.visibleDimCount,
            "The number of 'topHeader' is not as expected"
        );

        topHeader.each(function(dim) {
            const transform = window.d3.select(this).attr("transform");
            ok(
                transform === null || !transform.includes("rotate"), 
                `Axis '${dim}' is not horizontal as expected`
            );
        });
    });
}

// **********************
// 'columnLabels' argument
// **********************

function args_columnLabels_validArray() {
    it("should accept a valid list for columnLabels", async function () {
        const jsdom = await initIrisJsdom();
        const window = jsdom.window;
        const columnLabels = window.data.columns.map((_dim, i) => "Col" + i);
        window.eval(`
            scatterPlotMatrix = new ScatterPlotMatrix("mySPM", 1000, 1000);
        `);
        const categorical = [null, null, null, null, ["Virginica", "Versicolor", "Setosa"]];
        const config = {
            data: window.data,
            categorical: categorical,
            columnLabels: columnLabels
        }

        generate(window.scatterPlotMatrix, config, []);

        const topHeader = window.d3.select(".mspDiv")
            .selectAll(".topHeader");
        equal(
            topHeader.size(),
            window.scatterPlotMatrix.visibleDimCount,
            "The number of 'topHeader' is not as expected"
        );

        deepEqual(
            topHeader.nodes().map(function (element) {
                return window.d3.select(element).text();
            }),
            columnLabels.slice(0, window.scatterPlotMatrix.visibleDimCount),
            "Some 'dimension' groups are not labeled as expected"
        );
    });
}

function args_columnLabels_invalidArrayType() {
    it("should fix invalid elements and print a message", async function () {
        const jsdom = await initIrisJsdom();
        const window = jsdom.window;
        const columnLabels = "invalid";
        window.eval(`
            scatterPlotMatrix = new ScatterPlotMatrix("mySPM", 1000, 1000);
        `);
        const categorical = [null, null, null, null, ["Virginica", "Versicolor", "Setosa"]];
        const config = {
            data: window.data,
            categorical: categorical,
            columnLabels: columnLabels
        }

        generate(window.scatterPlotMatrix, config, [ "'columnLabels' must be an array\n" ]);

        const topHeader = window.d3.select(".mspDiv")
            .selectAll(".topHeader");
        equal(
            topHeader.size(),
            window.scatterPlotMatrix.visibleDimCount,
            "The number of 'topHeader' is not as expected"
        );

        deepEqual(
            topHeader.nodes().map(function (element) {
                return window.d3.select(element).text();
            }),
            window.data.columns.slice(0, window.scatterPlotMatrix.visibleDimCount),
            "Some 'dimension' groups are not labeled as expected"
        );
    });
}

// **********************
// 'continuousCS' argument
// **********************

function args_continuousCS_validValue() {
    it("should accept a valid 'continuousCS'", async function () {
        const jsdom = await initIrisJsdom();
        const window = jsdom.window;
        window.eval(`
            scatterPlotMatrix = new ScatterPlotMatrix("mySPM", 1000, 1000);
            continuousCsId = SpConst.CONTINUOUS_CS_IDS[6]; // "Rainbow"
        `);

        const config = {
            data: window.data,
            continuousCS: window.continuousCsId
        }
        generate(window.scatterPlotMatrix, config, []);

        equal(
            window.continuousCsId,
            window.scatterPlotMatrix.continuousCsId,
            `The 'continuousCS' (${window.scatterPlotMatrix.continuousCsId}) is not the provided one`
        );
    });
}

function args_continuousCS_fixInvalidValue() {
    it("should fix invalid 'continuousCS' and print a message", async function () {
        const jsdom = await initIrisJsdom();
        const window = jsdom.window;
        window.eval(`
            scatterPlotMatrix = new ScatterPlotMatrix("mySPM", 1000, 1000);
            defaultContinuousCsId = SpConst.CONTINUOUS_CS_IDS[0]; // "Viridis"
        `);

        const continuousCsId = "invalid";

        const config = {
            data: window.data,
            continuousCS: continuousCsId
        }
        generate(window.scatterPlotMatrix, config, [ `Unknown continuous color scale: ${continuousCsId}\n` ]);

        equal(
            window.defaultContinuousCsId,
            window.scatterPlotMatrix.continuousCsId,
            `The default 'continuousCS' (${window.scatterPlotMatrix.continuousCsId}) is not as expected`
        );
    });
}

// **********************
// 'categoricalCS' argument
// **********************

function args_categoricalCS_validValue() {
    it("should accept a valid 'categoricalCS'", async function () {
        const jsdom = await initIrisJsdom();
        const window = jsdom.window;
        window.eval(`
            scatterPlotMatrix = new ScatterPlotMatrix("mySPM", 1000, 1000);
            categoricalCsId = SpConst.CATEGORIAL_CS_IDS[4]; // "Set1"
            categoricalCs = SpConst.CATEGORIAL_CS[categoricalCsId];
        `);

        const zAxisDim = window.data.columns[4]; // "variety"

        const categorical = [null, null, null, null, ["Virginica", "Versicolor", "Setosa"]];
        const config = {
            data: window.data,
            categorical: categorical,
            zAxisDim: zAxisDim,
            categoricalCS: window.categoricalCsId
        }
        generate(window.scatterPlotMatrix, config, []);

        equal(
            window.categoricalCsId,
            window.scatterPlotMatrix.categoricalCsId,
            `The 'categoricalCs' (${window.scatterPlotMatrix.categoricalCsId}) is not the provided one`
        );

        checkCorrelationCircleCount(window);
        checkCorrelationCircleFill(window);
    });
}

function args_categoricalCS_fixInvalidValue() {
    it("should fix invalid 'categoricalCS' and print a message", async function () {
        const jsdom = await initIrisJsdom();
        const window = jsdom.window;
        window.eval(`
            scatterPlotMatrix = new ScatterPlotMatrix("mySPM", 1000, 1000);
            defaultCategoricalCsId = SpConst.CATEGORIAL_CS_IDS[0]; // "Category10"
            categoricalCs = SpConst.CATEGORIAL_CS[defaultCategoricalCsId];
        `);

        const zAxisDim = window.data.columns[4]; // "variety"
        const categoricalCsId = "invalid";

        const categorical = [null, null, null, null, ["Virginica", "Versicolor", "Setosa"]];
        const config = {
            data: window.data,
            categorical: categorical,
            zAxisDim: zAxisDim,
            categoricalCS: categoricalCsId
        }
        generate(window.scatterPlotMatrix, config, [ `Unknown categorical color scale: ${categoricalCsId}\n` ]);

        equal(
            window.defaultCategoricalCsId,
            window.scatterPlotMatrix.categoricalCsId,
            `The default 'categoricalCs' (${window.scatterPlotMatrix.categoricalCsId}) is not as expected`
        );

        checkCorrelationCircleCount(window);
        checkCorrelationCircleFill(window);
    });
}

function checkCorrelationCircleCount(window) {
    const corrPlot = window.d3.selectAll(".mspDiv .corrPlot");
    equal(
        corrPlot.size(),
        window.scatterPlotMatrix.visibleDimCount * (window.scatterPlotMatrix.visibleDimCount - 1) /2,
        `The number of correlation plots (${corrPlot.size()}) is not as expected`
    );

    const catCircleCount = window.d3.selectAll(".mspDiv .Cat.corrValues").size();
    const naCount = window.d3.selectAll(".mspDiv .naCorrNumber").size();
    equal(
        catCircleCount / 3 + naCount,
        window.scatterPlotMatrix.visibleDimCount * (window.scatterPlotMatrix.visibleDimCount - 1) /2,
        `The number of correlation plots (${catCircleCount / 3 + naCount}) is not as expected`
    );
}

function checkCorrelationCircleFill(window) {
    const corrPlot = window.d3.selectAll(".mspDiv .corrPlot");
    corrPlot.each(function() {
        const catCircle = window.d3.select(this).selectAll(".Cat.corrValues");
        catCircle.each(function(node) {
            const fill = window.d3.select(this).attr("fill");
            colorAssertion(
                window,
                fill,
                window.categoricalCs(node.data.catIndex),
                `The color for circle ${node.data.catIndex} is not as expected`
            );
        });
    });
}

// ***********
// API section
// ***********

// **************
// setKeptColumns
// **************

function api_keptColumns_validArray() {
    it("should accept a valid array for 'keptColumns'", async function () {
        const jsdom = await initIrisJsdom();
        const window = jsdom.window;
        window.eval(`
            scatterPlotMatrix = new ScatterPlotMatrix("mySPM", 1000, 1000);
        `);

        const config = {
            data: window.data
        }
        generate(window.scatterPlotMatrix, config, []);

        const keptColumns = [true, false, true, true, false];
        const keptDimensions = window.data.columns.filter((_dim, i) => keptColumns[i]);

        const inspect = stderr.inspect();
        window.scatterPlotMatrix.setKeptColumns(keptColumns);
        inspect.restore();
        deepEqual(inspect.output, []);

        const topHeader = window.d3.select(".mspDiv")
            .selectAll(".topHeader");
        equal(
            topHeader.size(),
            window.scatterPlotMatrix.visibleDimCount,
            "The number of 'topHeader' is not as expected"
        );

        deepEqual(
            topHeader.nodes().map(function (element) {
                return window.d3.select(element).text();
            }),
            keptDimensions.slice(0, window.scatterPlotMatrix.visibleDimCount),
            "Some 'dimension' groups are not labeled as expected"
        );
    });
}

// eslint-disable-next-line max-lines-per-function
function api_keptColumns_with_inputColumns() {
    // eslint-disable-next-line max-lines-per-function
    it("should accept a valid array for 'keptColumns' and keep 'inputColumns' right", async function () {
        const jsdom = await initIrisJsdom();
        const window = jsdom.window;
        window.eval(`
            scatterPlotMatrix = new ScatterPlotMatrix("mySPM", 1000, 1000);
        `);

        const inputColumns = [true, false, true, true, false];
        const config = {
            data: window.data,
            inputColumns: inputColumns
        }
        generate(window.scatterPlotMatrix, config, []);

        const keptColumns = inputColumns;
        const keptDimensions = window.data.columns.filter((_dim, i) => keptColumns[i]);

        const inspect = stderr.inspect();
        window.scatterPlotMatrix.setKeptColumns(keptColumns);
        inspect.restore();
        deepEqual(inspect.output, []);

        const topHeader = window.d3.select(".mspDiv")
            .selectAll(".topHeader");
        equal(
            topHeader.size(),
            window.scatterPlotMatrix.visibleDimCount,
            "The number of 'topHeader' is not as expected"
        );

        deepEqual(
            topHeader.nodes().map(function (element) {
                return window.d3.select(element).text();
            }),
            keptDimensions.slice(0, window.scatterPlotMatrix.visibleDimCount),
            "Some 'dimension' groups are not labeled as expected"
        );

        deepEqual(
            topHeader.nodes().map(function (element) {
                return window.d3.select(element).classed("input");
            }),
            inputColumns.filter(isInput => isInput),
            "Some 'dimension' groups doesn't have an 'input' class as expected"
        );

        deepEqual(
            topHeader.nodes().map(function (element) {
                return !window.d3.select(element).classed("output");
            }),
            inputColumns.filter(isInput => isInput),
            "Some 'dimension' groups doesn't have an 'output' class as expected"
        );
    });
}

// ***************
// setCorrPlotType
// ***************

function api_corrPlotType_validValue() {
    it("should accept a valid string for 'corrPlotType'", async function () {
        const jsdom = await initIrisJsdom();
        const window = jsdom.window;
        window.eval(`
            scatterPlotMatrix = new ScatterPlotMatrix("mySPM", 1000, 1000);
            defaultCorrPlotCSId = SpConst.CONTINUOUS_CS_IDS[0]; // "Viridis"
            corrPlotCs = SpConst.CONTINUOUS_CS[defaultCorrPlotCSId];
        `);

        const config = {
            data: window.data
        }
        generate(window.scatterPlotMatrix, config, []);

        const inspect = stderr.inspect();
        window.scatterPlotMatrix.setCorrPlotType("Text");
        inspect.restore();
        deepEqual(inspect.output, []);

        checkCorrelationTextCount(window);
        checkCorrelationTextFill(window);
    });
}

function api_corrPlotType_fixInvalidValue() {
    it("should fix invalid 'corrPlotType' and print a message", async function () {
        const jsdom = await initIrisJsdom();
        const window = jsdom.window;
        window.eval(`
            scatterPlotMatrix = new ScatterPlotMatrix("mySPM", 1000, 1000);
        `);

        const corrPlotType = "invalid";
        const defaultCorrPlotType = "Circles";

        const config = {
            data: window.data
        }
        generate(window.scatterPlotMatrix, config, []);

        const inspect = stderr.inspect();
        window.scatterPlotMatrix.setCorrPlotType(corrPlotType);
        inspect.restore();
        deepEqual(inspect.output, [ `Unknown correlation plot type: ${corrPlotType}\n` ]);

        equal(
            defaultCorrPlotType,
            window.scatterPlotMatrix.corrPlotType,
            `The default 'corrPlotType' (${window.scatterPlotMatrix.corrPlotType}) is not as expected`
        );

        checkCircleAllCount(window);
    });
}

// *************
// setCorrPlotCS
// *************

function api_corrPlotCS_validValue() {
    it("should accept a valid string for 'corrPlotCS'", async function () {
        const jsdom = await initIrisJsdom();
        const window = jsdom.window;
        window.eval(`
            scatterPlotMatrix = new ScatterPlotMatrix("mySPM", 1000, 1000);
            corrPlotCsId = SpConst.CONTINUOUS_CS_IDS[6]; // "Rainbow"
            corrPlotCs = SpConst.CONTINUOUS_CS[corrPlotCsId];
        `);

        const config = {
            data: window.data,
            corrPlotType: "Text"
        }
        generate(window.scatterPlotMatrix, config, []);

        const inspect = stderr.inspect();
        window.scatterPlotMatrix.setCorrPlotCS(window.corrPlotCsId);
        inspect.restore();
        deepEqual(inspect.output, []);

        checkCorrelationTextCount(window);
        checkCorrelationTextFill(window);
    });
}

function api_corrPlotCS_fixInvalidValue() {
    it("should ignore invalid 'corrPlotCS' and print a message", async function () {
        const jsdom = await initIrisJsdom();
        const window = jsdom.window;
        window.eval(`
            scatterPlotMatrix = new ScatterPlotMatrix("mySPM", 1000, 1000);
            defaultCorrPlotCSId = SpConst.CONTINUOUS_CS_IDS[21]; // "RdBu"
            corrPlotCs = SpConst.CONTINUOUS_CS[defaultCorrPlotCSId];
        `);

        const corrPlotCsId = "invalid";

        const config = {
            data: window.data,
            corrPlotType: "Text"
        }
        generate(window.scatterPlotMatrix, config, []);

        const inspect = stderr.inspect();
        window.scatterPlotMatrix.setCorrPlotCS(corrPlotCsId);
        inspect.restore();
        deepEqual(inspect.output, [ `Unknown correlation color scale: ${corrPlotCsId}\n` ]);

        equal(
            window.defaultCorrPlotCSId,
            window.scatterPlotMatrix.corrPlotCsId,
            `The default 'corrPlotCS' (${window.scatterPlotMatrix.corrPlotCsId}) is not as expected`
        );

        checkCorrelationTextCount(window);
        checkCorrelationTextFill(window);
    });
}

// ***********************
// setContinuousColorScale
// ***********************

function api_continuousCS_validValue() {
    it("should accept a valid string for 'continuousCS'", async function () {
        const jsdom = await initIrisJsdom();
        const window = jsdom.window;
        window.eval(`
            scatterPlotMatrix = new ScatterPlotMatrix("mySPM", 1000, 1000);
            continuousCsId = SpConst.CONTINUOUS_CS_IDS[6]; // "Rainbow"
        `);

        const config = {
            data: window.data
        }
        generate(window.scatterPlotMatrix, config, []);

        const inspect = stderr.inspect();
        window.scatterPlotMatrix.setContinuousColorScale(window.continuousCsId);
        inspect.restore();
        deepEqual(inspect.output, []);
    });
}

function api_continuousCS_fixInvalidValue() {
    it("should ignore invalid 'continuousCS' and print a message", async function () {
        const jsdom = await initIrisJsdom();
        const window = jsdom.window;
        window.eval(`
            scatterPlotMatrix = new ScatterPlotMatrix("mySPM", 1000, 1000);
            defaultContinuousCsId = SpConst.CONTINUOUS_CS_IDS[0]; // "Viridis"
        `);

        const continuousCsId = "invalid";

        const config = {
            data: window.data
        }
        generate(window.scatterPlotMatrix, config, []);

        const inspect = stderr.inspect();
        window.scatterPlotMatrix.setContinuousColorScale(continuousCsId);
        inspect.restore();
        deepEqual(inspect.output, [ `Unknown continuous color scale: ${continuousCsId}\n` ]);

        equal(
            window.defaultContinuousCsId,
            window.scatterPlotMatrix.continuousCsId,
            `The default 'continuousCS' (${window.scatterPlotMatrix.continuousCsId}) is not as expected`
        );
    });
}

// ***********************
// setCategoricalColorScale
// ***********************

function api_categoricalCS_validValue() {
    it("should accept a valid 'categoricalCS'", async function () {
        const jsdom = await initIrisJsdom();
        const window = jsdom.window;
        window.eval(`
            scatterPlotMatrix = new ScatterPlotMatrix("mySPM", 1000, 1000);
            categoricalCsId = SpConst.CATEGORIAL_CS_IDS[4]; // "Set1"
            categoricalCs = SpConst.CATEGORIAL_CS[categoricalCsId];
        `);

        const zAxisDim = window.data.columns[4]; // "variety"

        const categorical = [null, null, null, null, ["Virginica", "Versicolor", "Setosa"]];
        const config = {
            data: window.data,
            categorical: categorical,
            zAxisDim: zAxisDim
        }
        generate(window.scatterPlotMatrix, config, []);

        const inspect = stderr.inspect();
        window.scatterPlotMatrix.setCategoricalColorScale(window.categoricalCsId);
        inspect.restore();
        deepEqual(inspect.output, []);

        equal(
            window.categoricalCsId,
            window.scatterPlotMatrix.categoricalCsId,
            `The 'categoricalCs' (${window.scatterPlotMatrix.categoricalCsId}) is not the provided one`
        );

        checkCorrelationCircleCount(window);
        checkCorrelationCircleFill(window);
    });
}

function api_categoricalCS_fixInvalidValue() {
    it("should fix invalid 'categoricalCS' and print a message", async function () {
        const jsdom = await initIrisJsdom();
        const window = jsdom.window;
        window.eval(`
            scatterPlotMatrix = new ScatterPlotMatrix("mySPM", 1000, 1000);
            defaultCategoricalCsId = SpConst.CATEGORIAL_CS_IDS[0]; // "Category10"
            categoricalCs = SpConst.CATEGORIAL_CS[defaultCategoricalCsId];
        `);

        const zAxisDim = window.data.columns[4]; // "variety"
        const categoricalCsId = "invalid";

        const categorical = [null, null, null, null, ["Virginica", "Versicolor", "Setosa"]];
        const config = {
            data: window.data,
            categorical: categorical,
            zAxisDim: zAxisDim
        }
        generate(window.scatterPlotMatrix, config, []);

        const inspect = stderr.inspect();
        window.scatterPlotMatrix.setCategoricalColorScale(categoricalCsId);
        inspect.restore();
        deepEqual(inspect.output, [ `Unknown categorical color scale: ${categoricalCsId}\n` ]);

        equal(
            window.defaultCategoricalCsId,
            window.scatterPlotMatrix.categoricalCsId,
            `The 'categoricalCs' (${window.scatterPlotMatrix.categoricalCsId}) is not the provided one`
        );

        checkCorrelationCircleCount(window);
        checkCorrelationCircleFill(window);
    });
}

// ****************
// common functions
// ****************

function generate(scatterPlotMatrix, config, expectedOutput) {
    const inspect = stderr.inspect();
    scatterPlotMatrix.generate(config);
    inspect.restore();
    deepEqual(inspect.output, expectedOutput);
}

function colorAssertion(window, actual, expected, message) {
    equal(
        window.d3.color(actual).formatHex(),
        window.d3.color(expected).formatHex(),
        message
    );
}
