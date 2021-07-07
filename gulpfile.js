const { src, dest, series, parallel, watch } = require("gulp");
const path = require("path");
const del = require("del");
const ts = require("gulp-typescript");
const tsProject = ts.createProject("src/Typescript/tsconfig.json");
const sourcemaps = require("gulp-sourcemaps");
const eslint = require("gulp-eslint");
const mocha = require("gulp-mocha");
const exec = require("child_process").exec;

// TO CUSTOMIZE (Path to 'RScript.exe')
const rScriptFullName = "Rscript"; // '"C:/Program Files/R/R-3.6.1/bin/x64/Rscript.exe"';

/** 
 * Clean generated files.
 **/
const clean = series(cleanCssFiles, cleanJsFiles, cleanCssHtmlWidget, cleanJsHtmlWidget);
clean.description = "Clean generated files.";

/** 
 * Clean JS htmlWidget files.
 **/
function cleanJsHtmlWidget() {
    return del([
        "htmlwidget/spm/inst/htmlwidgets/lib/scatterPlotMatrix/*.js",
        "htmlwidget/msp/inst/htmlwidgets/lib/multipleScatterPlot/*.js"
    ]);
}
cleanJsHtmlWidget.description = "Clean JS htmlWidget files.";
  
/** 
 * Clean CSS htmlWidget files.
 **/
function cleanCssHtmlWidget() {
    return del([
        "htmlwidget/spm/inst/htmlwidgets/lib/scatterPlotMatrix/*.css",
        "htmlwidget/msp/inst/htmlwidgets/lib/multipleScatterPlot/*.css"
    ]);
}
cleanCssHtmlWidget.description = "Clean CSS htmlWidget files.";
  
/** 
 * Clean generated JS files.
 **/
function cleanJsFiles() {
    return del([
        "dist/maps",
        "dist/*.js"
    ]);
}
cleanJsFiles.description = "Clean generated JS files.";
  
/** 
 * Clean generated CSS files.
 **/
function cleanCssFiles() {
    return del([
        "dist/*.css"
    ]);
}
cleanCssFiles.description = "Clean generated CSS files.";
  
/** 
 * Run eslint on 'src/Typescript/' files.
 **/
function tslint() {
    return src(["./src/Typescript/**/*.ts"])
        .pipe(eslint())
        .pipe(eslint.format())
        .pipe(eslint.failAfterError());
}
tslint.description = "Run eslint on 'src/Typescript/' files.";

/** 
 * Copy js files to 'htmlwidget/xxx/inst/htmlwidgets/lib' directories.
 **/
const updateJsHtmlWidgetFiles = series(
    cleanJsHtmlWidget, 
    function copySpmJsFiles() {
        return src(["dist/**/*.js"])
            .pipe(dest("htmlwidget/spm/inst/htmlwidgets/lib/scatterPlotMatrix"));
    },
    function copyMspJsFiles() {
        return src(["dist/**/*.js"])
            .pipe(dest("htmlwidget/msp/inst/htmlwidgets/lib/multipleScatterPlot"));
    });
updateJsHtmlWidgetFiles.description = "Copy js files to 'htmlwidget/xxx/inst/htmlwidgets/lib' directories.";

/** 
 * Copy css files to 'htmlwidget/xxx/inst/htmlwidgets/lib' directories.
 **/
const updateCssHtmlWidgetFiles = series(
    cleanCssHtmlWidget, 
    function copyCssFiles() {
        return src(["dist/**/scatterPlotMatrix.css"])
            .pipe(dest("htmlwidget/spm/inst/htmlwidgets/lib/scatterPlotMatrix"));
    },
    function copyCssFiles() {
        return src(["dist/**/multipleScatterPlot.css"])
            .pipe(dest("htmlwidget/msp/inst/htmlwidgets/lib/multipleScatterPlot"));
    });
updateCssHtmlWidgetFiles.description = "Copy css files to 'htmlwidget/xxx/inst/htmlwidgets/lib' directories.";

/** 
 * Copy css files to 'dist' directory.
 **/
const processCssFiles = series(cleanCssFiles, function copyCssFiles() {
    return src(["./src/css/**/*.css"])
        .pipe(dest("dist"))
});
processCssFiles.description = "Copy css files to 'dist' directory.";

/** 
 * Run Mocha unit testing.
 **/
function unitTesting(done) {
    src("test/mocha/*.js", {read: false})
        .pipe(mocha({reporter: "nyan"}));
    done();
}
unitTesting.description = "Run Mocha unit testing.";

/** 
 * Transpil 'src/Typescript/' files and generate sourcemaps; destination is 'dist/'.
 **/
function transpilTsFiles() {
    return tsProject.src()
        .pipe(sourcemaps.init())
        .pipe(tsProject()).js
        .pipe(sourcemaps.write("./maps", {includeContent: false, sourceRoot: "."}))
        .pipe(dest("dist"));
}
transpilTsFiles.description = "Transpil 'src/Typescript/' files and generate sourcemaps; destination is 'dist/'.";

/** 
 * Transpil and lint 'src/Typescript/' files.
 **/
const processTsFiles = series(cleanJsFiles, tslint, transpilTsFiles);
processTsFiles.description = "Transpil and lint 'src/Typescript/' files.";

/** 
 * Generate roxygen documentation by running command 'Rscript.exe -e devtools::document(\"./htmlwidget/spm\")'.
 **/
function generateSpmWidgetDoc(cb) {
    const htmlwidgetPath = path.resolve("./htmlwidget/spm").split("\\").join("/");
    exec(rScriptFullName + " -e \"devtools::document('" + htmlwidgetPath + "')\"", function (err, stdout, stderr) {
        console.log(stdout);
        console.log(stderr);
        cb(err);
    });
}
generateSpmWidgetDoc.description = "Generate roxygen documentation by running command 'Rscript.exe -e devtools::document(\"./htmlwidget/spm\")'.'";

/** 
 * Install 'scatterPlotMatrix' htmlwidget by running command 'Rscript.exe -e devtools::install_local(\"./htmlwidget/spm/\")'.
 **/
function installSpmWidget(cb) {
    const htmlwidgetPath = path.resolve("./htmlwidget/spm").split("\\").join("/");
    exec(rScriptFullName + " -e \"devtools::install_local('" + htmlwidgetPath + "',force=TRUE)\"", function (err, stdout, stderr) {
        console.log(stdout);
        console.log(stderr);
        cb(err);
    });
}
installSpmWidget.description = "Install 'scatterPlotMatrix' htmlwidget by running command 'Rscript.exe -e devtools::install_local(\"htmlwidget/spm/\")'";

/** 
 * Generate roxygen documentation by running command 'Rscript.exe -e devtools::document(\"./htmlwidget/msp\")'.
 **/
 function generateMspWidgetDoc(cb) {
    const htmlwidgetPath = path.resolve("./htmlwidget/msp").split("\\").join("/");
    exec(rScriptFullName + " -e \"devtools::document('" + htmlwidgetPath + "')\"", function (err, stdout, stderr) {
        console.log(stdout);
        console.log(stderr);
        cb(err);
    });
}
generateMspWidgetDoc.description = "Generate roxygen documentation by running command 'Rscript.exe -e devtools::document(\"./htmlwidget/msp\")'.'";

/** 
 * Install 'multipleScatterPlot' htmlwidget by running command 'Rscript.exe -e devtools::install_local(\"./htmlwidget/msp\")'.
 **/
function installMspWidget(cb) {
    const htmlwidgetPath = path.resolve("./htmlwidget/msp").split("\\").join("/");
    exec(rScriptFullName + " -e \"devtools::install_local('" + htmlwidgetPath + "',force=TRUE)\"", function (err, stdout, stderr) {
        console.log(stdout);
        console.log(stderr);
        cb(err);
    });
}
installMspWidget.description = "Install 'multipleScatterPlot' htmlwidget by running command 'Rscript.exe -e devtools::install_local(\"htmlwidget/msp\")'";

/** 
 * Call 'processTsFiles' and 'updateHtmlWidgetFiles' when the contents of 'src/Typescript/' is changed.
 **/
function watchTsFiles() {
    watch([
        "src/Typescript/**"
    ], 
    series(processTsFiles, updateJsHtmlWidgetFiles));
}
watchTsFiles.description = "Call 'processTsFiles' and 'updateJsHtmlWidgetFiles' when the contents of 'src/Typescript/' is changed.";

/** 
 * Call 'updateCssFiles' and 'updateCssHtmlWidgetFiles' when the contents of 'src/css/' is changed.
 **/
function watchCssFiles() {
    watch([
        "src/css/**"
    ], 
    series(processCssFiles, updateCssHtmlWidgetFiles));
}
watchCssFiles.description = "Call 'updateCssFiles' and 'updateCssHtmlWidgetFiles' when the contents of 'src/css/' is changed.";

/** 
 * Generate 'htmlwidget' doc when the content of 'htmlwidget/spm/R' directory is changed.
 **/
function watchRSpmWidget() {
    watch(["htmlwidget/spm/R/**"], generateSpmWidgetDoc);
}
watchRSpmWidget.description = "Generate 'htmlwidget' doc when the content of 'htmlwidget/spm/R' directory is changed.";

/** 
 * Install 'scatterPlotMatrix' htmlwidget when the content of 'htmlwidget/spm' directory is changed.
 **/
function watchSpmWidget() {
    watch(["htmlwidget/spm/**", "!htmlwidget/spm/R/**"], installSpmWidget);
}
watchSpmWidget.description = "Install 'scatterPlotMatrix' htmlwidget when the content of 'htmlwidget/spm' directory is changed.";

/** 
 * Generate 'htmlwidget' doc when the content of 'htmlwidget/msp/R' directory is changed.
 **/
 function watchRMspWidget() {
    watch(["htmlwidget/msp/R/**"], generateMspWidgetDoc);
}
watchRMspWidget.description = "Generate 'htmlwidget' doc when the content of 'htmlwidget/msp/R' directory is changed.";

/** 
 * Install 'multipleScatterPlot' htmlwidget when the content of 'htmlwidget/msp' directory is changed.
 **/
function watchMspWidget() {
    watch(["htmlwidget/msp/**", "!htmlwidget/msp/R/**"], installMspWidget);
}
watchMspWidget.description = "Install 'multipleScatterPlot' htmlwidget when the content of 'htmlwidget/msp' directory is changed.";

/** 
 * Run ts linter, generate 'dist' directory, run Mocha unit testing, and update the R packages 'scatterPlotMatrix' and 'multipleScatterPlot' (htmlwidget).
 **/
const buildScatterPlotMatrix = series(processTsFiles, processCssFiles, unitTesting, updateCssHtmlWidgetFiles, updateJsHtmlWidgetFiles, generateSpmWidgetDoc, generateMspWidgetDoc);
buildScatterPlotMatrix.description = "Run ts linter, generate 'dist' directory, run Mocha unit testing, and intall the R package 'scatterPlotMatrix' (htmlwidget).";

exports.clean = clean;
exports.tslint = tslint;
exports.transpilTsFiles = transpilTsFiles;
exports.processTsFiles = processTsFiles;
exports.installSpmWidget = installSpmWidget;
exports.installMspWidget = installMspWidget;
exports.installHtmlWidgets = series(installSpmWidget, installMspWidget);
exports.watchSrcFiles = parallel(watchCssFiles, watchTsFiles, watchRSpmWidget, watchSpmWidget, watchRMspWidget, watchMspWidget);
exports.unitTesting = unitTesting;
exports.buildScatterPlotMatrix = buildScatterPlotMatrix;
