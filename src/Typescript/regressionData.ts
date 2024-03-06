// @ts-ignore
import * as d3 from "../../node_modules/d3-regression/dist/d3-regression.esm";
import { RegressionPlot } from "./regressionPlot";
import { Row } from "./spConst";

export type LinearRegression = [number, number][] &{
    rSquared: number
};
    export class RegressionData {

        static readonly bandwidth = 0.75;

        plot: RegressionPlot;

        zFilter?: (_row: Row) => boolean;

        uncutLinearRegression: LinearRegression | null = null;

        cutLinearRegression: LinearRegression | null = null;

        uncutLoessRegression: [number, number][] | null = null;

        cutLoessRegression: [number, number][] | null = null;

        constructor(regressionPlot: RegressionPlot, zFilter?: (_row: Row) => boolean) {
            this.plot = regressionPlot;
            this.zFilter = zFilter;
        }

        computePlot() {
            const xDim = this.plot.scatterPlot.xColumn.dim;
            const yDim = this.plot.scatterPlot.yColumn.dim;
        
            // Compute uncut plot
            const filteredUncutData = this.filterData(this.plot.scatterPlot.spData.sampleData);
            if (this.plot.useLinearRep()) {
                // @ts-ignore
                this.uncutLinearRegression = d3.regressionLinear()
                    .x((d: Row) => d[xDim])
                    .y((d: Row) => d[yDim])(filteredUncutData);
            }
            if (this.plot.useLoessRep()) {
                // @ts-ignore
                this.uncutLoessRegression = d3.regressionLoess()
                    .x((d: Row) => d[xDim])
                    .y((d: Row) => d[yDim])
                    .bandwidth(RegressionData.bandwidth)(filteredUncutData);
            }

            // Compute cut plot
            const filteredCutData = this.filterData(this.plot.scatterPlot.spData.cutData());
            if (this.plot.useLinearRep()) {
                // @ts-ignore
                this.cutLinearRegression = d3.regressionLinear()
                    .x((d: Row) => d[xDim])
                    .y((d: Row) => d[yDim])(filteredCutData);
            }
            if (this.plot.useLoessRep()) {
                // @ts-ignore
                this.cutLoessRegression = d3.regressionLoess()
                    .x((d: Row) => d[xDim])
                    .y((d: Row) => d[yDim])
                    .bandwidth(RegressionData.bandwidth)(filteredCutData);
            }

            return this;
        }

        filterData(data: Row[]) {
            return this.zFilter ? data.filter(this.zFilter) : data;
        }
    }