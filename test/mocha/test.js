const { JSDOM } = require("jsdom");
const assert = require("assert");
const stdout = require("test-console").stdout;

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
    return jsdom;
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

});

describe("API", function () {
    this.timeout(0);
    
    describe("setContinuousColorScale", function () {
        describe("#acceptValidValue", api_continuousCS_validValue);
        describe("#fixInvalidValue", api_continuousCS_fixInvalidValue);
    });

    describe("setCategoricalColorScale", function () {
        describe("#acceptValidValue", api_categoricalCS_validValue);
        describe("#fixInvalidValue", api_categoricalCS_fixInvalidValue);
    });

    // describe("setKeptColumns", function () {
        // describe("#acceptValidArray", api_keptColumns_validArray);
        // describe("#invalidArrayType", api_keptColumns_invalidArrayType);
        // describe("#wrongArrayLength", api_keptColumns_wrongArrayLength);
    // });

    // describe("getValue", function () {
    //     describe("#acceptValidArray", validHistoArray);
    // });

    // describe("changeRow", function () {
    //     describe("#acceptValidArray", validHistoArray);
    // });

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
            scatterPlotMatrix = new spm.ScatterPlotMatrix("wrongId", 1000, 1000);
        `);

        const config = {
            data: []
        }
        assert.throws(
            () => window.scatterPlotMatrix.generate(config), 
            /Error: 'bindto' dom element not found:#wrongId/
        );
    });
}

// ***************
// 'data' argument
// ***************

function args_data_validData() {
    it("should accept a D3 friendly (row-oriented) data", async function () {
        const jsdom = await initMtcarsJsdom();
        const window = jsdom.window;
        window.eval(`
            scatterPlotMatrix = new spm.ScatterPlotMatrix("mySPM", 1000, 1000);
        `);
        const config = {
            data: window.mtcars
        }
        generate(window.scatterPlotMatrix, config, []);

        assert.equal(
            window.scatterPlotMatrix.spData.sampleData.length, 
            window.mtcars.length,
            "'scatterPlotMatrix.spData.sampleData' length should be equal to 'mtcars' row count"
        );
    });
}

function args_data_notRowOriented() {
    it("should refuse invalid value and throw an error", async function () {
        const jsdom = await initMtcarsJsdom();
        const window = jsdom.window;
        window.eval(`
            scatterPlotMatrix = new spm.ScatterPlotMatrix("mySPM", 1000, 1000);
        `);

        const config = {
            data: "invalid data"
        }
        assert.throws(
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
            scatterPlotMatrix = new spm.ScatterPlotMatrix("mySPM", 1000, 1000);
        `);

        const config = {
            data: []
        }
        assert.throws(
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
            scatterPlotMatrix = new spm.ScatterPlotMatrix("mySPM", 1000, 1000);
        `);
        const categorical = [null, null, [4, 6, 8], null, null, null, null, null, [0, 1], [0, 1], [3, 4, 5], [1, 2, 3, 4, 5, 6, 7, 8]];
        const config = {
            data: window.mtcars,
            categorical: categorical
        }
        generate(window.scatterPlotMatrix, config, []);

        assert.equal(
            window.scatterPlotMatrix.spData.dimensions.length, 
            window.mtcars.columns.length - 1, // 'model' column is removed
            "'scatterPlotMatrix.spData.dimensions' length should be equal to 'mtcars' column count minus one"
        );
        for (let i = 0; i < window.scatterPlotMatrix.spData.dimensions.length; i++) {
            assert.equal(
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
            scatterPlotMatrix = new spm.ScatterPlotMatrix("mySPM", 1000, 1000);
        `);

        const categorical = "invalid";
        const config = {
            data: window.mtcars,
            categorical: categorical
        }
        generate(window.scatterPlotMatrix, config, [ "'categorical' must be an array\n" ]);

        assert.equal(
            window.scatterPlotMatrix.spData.dimensions.length, 
            window.mtcars.columns.length - 1, // 'model' column is removed
            "'scatterPlotMatrix.spData.dimensions' length should be equal to 'mtcars' column count minus one"
        );

        for (let i = 0; i < window.scatterPlotMatrix.spData.dimensions.length; i++) {
            assert.equal(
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
            scatterPlotMatrix = new spm.ScatterPlotMatrix("mySPM", 1000, 1000);
        `);

        const categorical = [null, [4, 6, 8], null, null, null, null, null, [0, 1], [0, 1], [3, 4, 5], [1, 2, 3, 4, 5, 6, 7, 8]];
        const config = {
            data: window.mtcars,
            categorical: categorical
        }
        generate(window.scatterPlotMatrix, config, [ "Length of 'categorical' must be equal to the number of columns of 'data'\n" ]);

        assert.equal(
            window.scatterPlotMatrix.spData.dimensions.length, 
            window.mtcars.columns.length - 1, // 'model' column is removed
            "'scatterPlotMatrix.spData.dimensions' length should be equal to 'mtcars' column count minus one"
        );

        for (let i = 0; i < window.scatterPlotMatrix.spData.dimensions.length; i++) {
            assert.equal(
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
            scatterPlotMatrix = new spm.ScatterPlotMatrix("mySPM", 1000, 1000);
        `);

        const inputColumns = [true, false, true, true, false, false, true, false, true, true, true, true];
        const config = {
            data: window.mtcars,
            inputColumns: inputColumns
        }
        generate(window.scatterPlotMatrix, config, []);

        const topHeader = window.d3.select(".mspDiv")
            .selectAll(".topHeader");
        assert.equal(
            topHeader.size(),
            window.scatterPlotMatrix.visibleColumnsLimit,
            "The number of 'topHeader' is not as expected"
        );

        assert.deepEqual(
            topHeader.nodes().map(function (element) {
                return window.d3.select(element).classed("input");
            }),
            inputColumns.slice(
                1, // 'model' column is removed
                window.scatterPlotMatrix.visibleColumnsLimit + 1
            ),
            "Some 'dimension' groups doesn't have an 'input' class as expected"
        );

        assert.deepEqual(
            topHeader.nodes().map(function (element) {
                return !window.d3.select(element).classed("output");
            }),
            inputColumns.slice(
                1, // 'model' column is removed
                window.scatterPlotMatrix.visibleColumnsLimit + 1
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
            scatterPlotMatrix = new spm.ScatterPlotMatrix("mySPM", 1000, 1000);
        `);

        const keptColumns = [true, false, true, true, false];
        const config = {
            data: window.iris,
            keptColumns: keptColumns
        }
        generate(window.scatterPlotMatrix, config, []);

        const keptDimensions = window.iris.columns.filter((_dim, i) => keptColumns[i]);

        const topHeader = window.d3.select(".mspDiv")
            .selectAll(".topHeader");
        assert.equal(
            topHeader.size(),
            window.scatterPlotMatrix.visibleColumnsLimit,
            "The number of 'topHeader' is not as expected"
        );

        assert.deepEqual(
            topHeader.nodes().map(function (element) {
                return window.d3.select(element).text();
            }),
            keptDimensions.slice(0, window.scatterPlotMatrix.visibleColumnsLimit),
            "Some 'dimension' groups are not labeled as expected"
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
            scatterPlotMatrix = new spm.ScatterPlotMatrix("mySPM", 1000, 1000);
        `);
        const categorical = [null, null, null, null, ["Virginica", "Versicolor", "Setosa"]];
        const config = {
            data: window.iris,
            categorical: categorical,
            rotateTitle: true
        }

        generate(window.scatterPlotMatrix, config, []);

        const topHeader = window.d3.select(".mspDiv")
            .selectAll(".topHeader");
        assert.equal(
            topHeader.size(),
            window.scatterPlotMatrix.visibleColumnsLimit,
            "The number of 'topHeader' is not as expected"
        );

        topHeader.each(function(dim) {
            assert.ok(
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
            scatterPlotMatrix = new spm.ScatterPlotMatrix("mySPM", 1000, 1000);
        `);
        const categorical = [null, null, null, null, ["Virginica", "Versicolor", "Setosa"]];
        const config = {
            data: window.iris,
            categorical: categorical,
            rotateTitle: false
        }

        generate(window.scatterPlotMatrix, config, []);

        const topHeader = window.d3.select(".mspDiv")
            .selectAll(".topHeader");
        assert.equal(
            topHeader.size(),
            window.scatterPlotMatrix.visibleColumnsLimit,
            "The number of 'topHeader' is not as expected"
        );

        topHeader.each(function(dim) {
            const transform = window.d3.select(this).attr("transform");
            assert.ok(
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
        const columnLabels = window.iris.columns.map((_dim, i) => "Col" + i);
        window.eval(`
            scatterPlotMatrix = new spm.ScatterPlotMatrix("mySPM", 1000, 1000);
        `);
        const categorical = [null, null, null, null, ["Virginica", "Versicolor", "Setosa"]];
        const config = {
            data: window.iris,
            categorical: categorical,
            columnLabels: columnLabels
        }

        generate(window.scatterPlotMatrix, config, []);

        const topHeader = window.d3.select(".mspDiv")
            .selectAll(".topHeader");
        assert.equal(
            topHeader.size(),
            window.scatterPlotMatrix.visibleColumnsLimit,
            "The number of 'topHeader' is not as expected"
        );

        assert.deepEqual(
            topHeader.nodes().map(function (element) {
                return window.d3.select(element).text();
            }),
            columnLabels.slice(0, window.scatterPlotMatrix.visibleColumnsLimit),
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
            scatterPlotMatrix = new spm.ScatterPlotMatrix("mySPM", 1000, 1000);
        `);
        const categorical = [null, null, null, null, ["Virginica", "Versicolor", "Setosa"]];
        const config = {
            data: window.iris,
            categorical: categorical,
            columnLabels: columnLabels
        }

        generate(window.scatterPlotMatrix, config, [ "'columnLabels' must be an array\n" ]);

        const topHeader = window.d3.select(".mspDiv")
            .selectAll(".topHeader");
        assert.equal(
            topHeader.size(),
            window.scatterPlotMatrix.visibleColumnsLimit,
            "The number of 'topHeader' is not as expected"
        );

        assert.deepEqual(
            topHeader.nodes().map(function (element) {
                return window.d3.select(element).text();
            }),
            window.iris.columns.slice(0, window.scatterPlotMatrix.visibleColumnsLimit),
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
            scatterPlotMatrix = new spm.ScatterPlotMatrix("mySPM", 1000, 1000);
            continuousCsId = spm.SpConst.CONTINUOUS_CS_IDS[3]; // "YlOrRd"
        `);

        const refColumnDim = window.iris.columns[0]; // "sepal.length"

        const config = {
            data: window.iris,
            refColumnDim: refColumnDim,
            continuousCS: window.continuousCsId
        }
        generate(window.scatterPlotMatrix, config, []);
    });
}

function args_continuousCS_fixInvalidValue() {
    it("should fix invalid 'continuousCS' and print a message", async function () {
        const jsdom = await initIrisJsdom();
        const window = jsdom.window;
        window.eval(`
            scatterPlotMatrix = new spm.ScatterPlotMatrix("mySPM", 1000, 1000);
            defaultContinuousCsId = spm.SpConst.CONTINUOUS_CS_IDS[0]; // "Blues"
        `);

        const refColumnDim = window.iris.columns[0]; // "sepal.length"
        const continuousCsId = "invalid";

        const config = {
            data: window.iris,
            refColumnDim: refColumnDim,
            continuousCS: continuousCsId
        }
        generate(window.scatterPlotMatrix, config, [ `Unknown continuous color scale: ${continuousCsId}\n` ]);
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
            scatterPlotMatrix = new spm.ScatterPlotMatrix("mySPM", 1000, 1000);
            categoricalCsId = spm.SpConst.CATEGORIAL_CS_IDS[4]; // "Set1"
        `);

        const refColumnDim = window.iris.columns[4]; // "variety"

        const categorical = [null, null, null, null, ["Virginica", "Versicolor", "Setosa"]];
        const config = {
            data: window.iris,
            categorical: categorical,
            refColumnDim: refColumnDim,
            categoricalCS: window.categoricalCsId
        }
        generate(window.scatterPlotMatrix, config, []);
    });
}

function args_categoricalCS_fixInvalidValue() {
    it("should fix invalid 'categoricalCS' and print a message", async function () {
        const jsdom = await initIrisJsdom();
        const window = jsdom.window;
        window.eval(`
            scatterPlotMatrix = new spm.ScatterPlotMatrix("mySPM", 1000, 1000);
            defaultCategoricalCsId = spm.SpConst.CATEGORIAL_CS_IDS[0]; // "Category10"
        `);

        const refColumnDim = window.iris.columns[4]; // "variety"
        const categoricalCsId = "invalid";

        const categorical = [null, null, null, null, ["Virginica", "Versicolor", "Setosa"]];
        const config = {
            data: window.iris,
            categorical: categorical,
            refColumnDim: refColumnDim,
            categoricalCS: categoricalCsId
        }
        generate(window.scatterPlotMatrix, config, [ `Unknown categorical color scale: ${categoricalCsId}\n` ]);
    });
}

// ***********
// API section
// ***********

// ***********************
// setContinuousColorScale
// ***********************

function api_continuousCS_validValue() {
    it("should accept a valid string for 'continuousCS'", async function () {
        const jsdom = await initIrisJsdom();
        const window = jsdom.window;
        window.eval(`
            scatterPlotMatrix = new spm.ScatterPlotMatrix("mySPM", 1000, 1000);
            continuousCsId = spm.SpConst.CONTINUOUS_CS_IDS[3]; // "YlOrRd"
        `);

        const refColumnDim = window.iris.columns[0]; // "sepal.length"

        const config = {
            data: window.iris,
            refColumnDim: refColumnDim
        }
        generate(window.scatterPlotMatrix, config, []);

        const inspect = stdout.inspect();
        window.scatterPlotMatrix.setContinuousColorScale(window.continuousCsId);
        inspect.restore();
        assert.deepEqual(inspect.output, []);
    });
}

function api_continuousCS_fixInvalidValue() {
    it("should ignore invalid 'continuousCS' and print a message", async function () {
        const jsdom = await initIrisJsdom();
        const window = jsdom.window;
        window.eval(`
            scatterPlotMatrix = new spm.ScatterPlotMatrix("mySPM", 1000, 1000);
            defaultContinuousCsId = spm.SpConst.CONTINUOUS_CS_IDS[0]; // "Blues"
        `);

        const refColumnDim = window.iris.columns[0]; // "sepal.length"
        const continuousCsId = "invalid";

        const config = {
            data: window.iris,
            refColumnDim: refColumnDim
        }
        generate(window.scatterPlotMatrix, config, []);

        const inspect = stdout.inspect();
        window.scatterPlotMatrix.setContinuousColorScale(continuousCsId);
        inspect.restore();
        assert.deepEqual(inspect.output, [ `Unknown continuous color scale: ${continuousCsId}\n` ]);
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
            scatterPlotMatrix = new spm.ScatterPlotMatrix("mySPM", 1000, 1000);
            categoricalCsId = spm.SpConst.CATEGORIAL_CS_IDS[4]; // "Set1"
        `);

        const refColumnDim = window.iris.columns[4]; // "variety"

        const categorical = [null, null, null, null, ["Virginica", "Versicolor", "Setosa"]];
        const config = {
            data: window.iris,
            categorical: categorical,
            refColumnDim: refColumnDim
        }
        generate(window.scatterPlotMatrix, config, []);

        const inspect = stdout.inspect();
        window.scatterPlotMatrix.setCategoricalColorScale(window.categoricalCsId);
        inspect.restore();
        assert.deepEqual(inspect.output, []);
    });
}

function api_categoricalCS_fixInvalidValue() {
    it("should fix invalid 'categoricalCS' and print a message", async function () {
        const jsdom = await initIrisJsdom();
        const window = jsdom.window;
        window.eval(`
            scatterPlotMatrix = new spm.ScatterPlotMatrix("mySPM", 1000, 1000);
            defaultCategoricalCsId = spm.SpConst.CATEGORIAL_CS_IDS[0]; // "Category10"
        `);

        const refColumnDim = window.iris.columns[4]; // "variety"
        const categoricalCsId = "invalid";

        const categorical = [null, null, null, null, ["Virginica", "Versicolor", "Setosa"]];
        const config = {
            data: window.iris,
            categorical: categorical,
            refColumnDim: refColumnDim
        }
        generate(window.scatterPlotMatrix, config, []);

        const inspect = stdout.inspect();
        window.scatterPlotMatrix.setCategoricalColorScale(categoricalCsId);
        inspect.restore();
        assert.deepEqual(inspect.output, [ `Unknown categorical color scale: ${categoricalCsId}\n` ]);
    });
}

// ****************
// common functions
// ****************

function generate(scatterPlotMatrix, config, expectedOutput) {
    const inspect = stdout.inspect();
    scatterPlotMatrix.generate(config);
    inspect.restore();
    assert.deepEqual(inspect.output, expectedOutput);
}
