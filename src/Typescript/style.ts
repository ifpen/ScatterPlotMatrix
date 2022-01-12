// eslint-disable-next-line no-unused-vars
namespace spm {
    export class Style {

        bindto: string;
        
        cssRules: Record<string, string | string[]> | null | undefined;

        scatterPlotProperties: ScatterPlotProperties = {
            /** Opacity value used for points et regressions representation */
            globalAlpha: 0.5,
            point: {
                /** Color used when a point is faded (because filtered by cutoffs) */
                fadedColor: "#cccccc",
            
                /** Color used when a point is to hightlight (mouse hover) */
                hlColor: "#000000",
            
                /** Radius used to draw points as circles */
                radius: 2,
            
                /** Color used when categories coloring is not active */
                noCatColor: "#69b3a2"
            },
            regression: {
                /** Color used when categories coloring is not active */
                noCatColor: "#43665e",

                /** Color used when categories coloring is active */
                allCatColor: "#69b3a2",

                /** Width of path stroke */
                strokeWidth: 4
            }
        };

        constructor(bindto: string) {
            this.bindto = bindto;
        }

        public initWith(
            cssRules: Record<string, string | string[]> | null | undefined,
            scatterPlotProperties: ScatterPlotProperties
        ) {
            this.cssRules = cssRules;

            if (scatterPlotProperties) {
                if (typeof scatterPlotProperties.globalAlpha !== "undefined") {
                    if (Style.isValidAlpha(scatterPlotProperties.globalAlpha)) {
                        this.scatterPlotProperties.globalAlpha = +scatterPlotProperties.globalAlpha;
                    }
                    else {
                        console.error(`scatterPlotProperties.point.globalAlpha ${scatterPlotProperties.globalAlpha} is invalid`);
                    }
                }
            }

            if (scatterPlotProperties && scatterPlotProperties.point) {
                this.initPointPlotPropertiesWith(scatterPlotProperties.point);
            }

            if (scatterPlotProperties && scatterPlotProperties.regression) {
                this.initRegressionPlotPropertiesWith(scatterPlotProperties.regression);
            }
        }

        public initPointPlotPropertiesWith(pointPlotProperties: PointPlotProperties) {
            if (typeof pointPlotProperties.fadedColor !== "undefined") {
                if (Style.isValidColor(pointPlotProperties.fadedColor)) {
                    this.scatterPlotProperties.point.fadedColor = pointPlotProperties.fadedColor;
                }
                else {
                    console.error(`scatterPlotProperties.point.fadedColor ${pointPlotProperties.fadedColor} is invalid`);
                }
            }

            if (typeof pointPlotProperties.hlColor !== "undefined") {
                if (Style.isValidColor(pointPlotProperties.hlColor)) {
                    this.scatterPlotProperties.point.hlColor = pointPlotProperties.hlColor;
                }
                else {
                    console.error(`scatterPlotProperties.point.hlColor ${pointPlotProperties.hlColor} is invalid`);
                }
            }

            if (typeof pointPlotProperties.radius !== "undefined") {
                if (Style.isPositiveNumber(pointPlotProperties.radius)) {
                    this.scatterPlotProperties.point.radius = +pointPlotProperties.radius;
                }
                else {
                    console.error(`scatterPlotProperties.point.radius ${pointPlotProperties.radius} is invalid`);
                }
            }

            if (typeof pointPlotProperties.noCatColor !== "undefined") {
                if (Style.isValidColor(pointPlotProperties.noCatColor)) {
                    this.scatterPlotProperties.point.noCatColor = pointPlotProperties.noCatColor;
                }
                else {
                    console.error(`scatterPlotProperties.point.noCatColor ${pointPlotProperties.noCatColor} is invalid`);
                }
            }
        }

        private initRegressionPlotPropertiesWith(regressionPlotProperties: RegressionPlotProperties) {
            if (typeof regressionPlotProperties.noCatColor !== "undefined") {
                if (Style.isValidColor(regressionPlotProperties.noCatColor)) {
                    this.scatterPlotProperties.regression.noCatColor = regressionPlotProperties.noCatColor;
                }
                else {
                    console.error(`scatterPlotProperties.regression.noCatColor ${regressionPlotProperties.noCatColor} is invalid`);
                }
            }

            if (typeof regressionPlotProperties.allCatColor !== "undefined") {
                if (Style.isValidColor(regressionPlotProperties.allCatColor)) {
                    this.scatterPlotProperties.regression.allCatColor = regressionPlotProperties.allCatColor;
                }
                else {
                    console.error(`scatterPlotProperties.regression.allCatColor ${regressionPlotProperties.allCatColor} is invalid`);
                }
            }

            if (typeof regressionPlotProperties.strokeWidth !== "undefined") {
                if (Style.isPositiveNumber(regressionPlotProperties.strokeWidth)) {
                    this.scatterPlotProperties.regression.strokeWidth = +regressionPlotProperties.strokeWidth;
                }
                else {
                    console.error(`scatterPlotProperties.regression.strokeWidth ${regressionPlotProperties.strokeWidth} is invalid`);
                }
            }
        }

        static isValidColor(colorSpecifier: string) {
            return colorSpecifier !== null && d3.color(colorSpecifier) !== null;
        }

        static isValidAlpha(value: number | string) {
            if (value) {
                const valueAsNumber = +value;
                return valueAsNumber >= 0 && valueAsNumber <= 1 && valueAsNumber.toString(10) === value.toString(10);

            }
            return false;
        }

        static isPositiveNumber(value: number | string) {
            if (value) {
                const valueAsNumber = +value;
                return valueAsNumber >= 0 && valueAsNumber.toString(10) === value.toString(10);

            }
            return false;
        }

        public applyCssRules() {
            if (this.cssRules) {
                for (const [selector, declarations] of Object.entries(this.cssRules)) {
                    const selection = d3.select(this.bindto).selectAll(selector);
    
                    const applyDeclaration = (declaration: string) => {
                        const splitted = declaration.split(":");
                        if (splitted.length === 2) {
                            selection.style(splitted[0], splitted[1]);
                        }
                        else {
                            console.error("Invalid CSS declaration:", declaration);
                        }
                    }
                    if (Array.isArray(declarations)) {
                        declarations.forEach(applyDeclaration);
                    }
                    if (typeof declarations === "string") {
                        applyDeclaration(declarations);
                    }
                }
            }
        }
    }

    export type PointPlotProperties = {
        fadedColor: string;
        hlColor: string;
        radius: number;
        noCatColor: string;
    };

    export type RegressionPlotProperties = {
        noCatColor: string;
        allCatColor: string;
        strokeWidth: number;
    };

    export type ScatterPlotProperties = {
        globalAlpha: number;
        point: spm.PointPlotProperties;
        regression: spm.RegressionPlotProperties;
    };
}