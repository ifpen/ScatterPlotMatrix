// eslint-disable-next-line no-unused-vars
namespace spm {
    export class DistributionData {

        plot: DistributionPlot;

        uncutDensityScale: d3.ScaleLinear<number, number> = d3.scaleLinear();

        uncutDensity: [number, number][] | null = null;

        cutDensityScale: d3.ScaleLinear<number, number> = d3.scaleLinear();

        cutDensity: [number, number][] | null = null;

        uncutHistoScale: d3.ScaleLinear<number, number> = d3.scaleLinear();

        uncutBins: Array<d3.Bin<number, number>> | null = null;

        cutHistoScale: d3.ScaleLinear<number, number> = d3.scaleLinear();

        cutBins: Array<d3.Bin<number, number>> | null = null;

        zCatDescription?: CatDescription;

        violinCatDescription?: CatDescription;

        constructor(
            distributionPlot: DistributionPlot, 
            zCatDescription?: CatDescription
    ) {
            this.plot = distributionPlot;
            this.zCatDescription = zCatDescription;
        }

        computePlot(
            violinCatDescription?: CatDescription
        ) {
            this.violinCatDescription = violinCatDescription;

            // Compute uncut plot
            const filteredUncutData = this.filterData(this.plot.spData.sampleData);
            this.computeUncutPlot(filteredUncutData);

            // Compute cut plot
            const filteredCutData = this.filterData(this.plot.spData.cutData());
            this.computeCutPlot(filteredCutData);

            // Adjust domain between cut and uncut
            if (filteredCutData.length > filteredUncutData.length / 2.0) {
                if (this.plot.useDensityRep()) {
                    const max = d3.max([this.cutDensityScale.domain(), this.uncutDensityScale.domain()], d => d[1]);
                    if (max) {
                        this.uncutDensityScale.domain([0, max]);
                        this.cutDensityScale.domain([0, max]);
                    }
                }
                if (this.plot.useHistogramRep()) {
                    this.cutHistoScale.domain(this.uncutHistoScale.domain());
                }
            }

            return this;
        }

        filterData(data: Row[]) {
            const violinCatDescription = this.violinCatDescription ;
            const filtered = violinCatDescription 
                ? data.filter(function(row: Row) {
                    return row[violinCatDescription.column.dim] === violinCatDescription.catIndex;
                }) 
                : data;

            const zCatDescription = this.zCatDescription ;
            return zCatDescription 
                ? filtered.filter(function(row: Row) {
                    return row[zCatDescription.column.dim] === zCatDescription.catIndex;
                }) 
                : filtered;
        }

        private computeUncutPlot(uncutData: Row[]) {
            const thisData = this;
            
            const data = uncutData.map(function(row) { return row[thisData.plot.column.dim]; })

            if (this.plot.useDensityRep()) {
                this.uncutDensity = this.computeDensityPlot(data, this.uncutDensityScale);
            }

            if (this.plot.useHistogramRep()) {
                this.uncutBins = this.computeHistogramPlot(data, this.uncutHistoScale);
            }

            return this;
        }

        private computeCutPlot(cutData: Row[]) {
            const thisData = this;

            const data = cutData.map(function(row) { return row[thisData.plot.column.dim]; })

            if (this.plot.useDensityRep()) {
                this.cutDensity = this.computeDensityPlot(data, this.cutDensityScale);
            }

            if (this.plot.useHistogramRep()) {
                this.cutBins = this.computeHistogramPlot(data, this.cutHistoScale);
            }

            return this;
        }

        private computeDensityPlot(
            data: number[],
            densityScale: d3.ScaleLinear<number, number>
        ) {
            const bandwidth = 0.9 * Math.min(
                this.plot.column.sd, 
                Math.abs(this.plot.column.p75 - this.plot.column.p25) / 1.34
            ) * Math.pow(data.length, -0.2);
            const thresholds = this.plot.valuesScale.ticks(40);
            const density = DistributionData.kde(DistributionData.epanechnikov(bandwidth), thresholds, data) as [number, number][];
            density.push([thresholds[thresholds.length - 1], 0]);
            density.unshift([thresholds[0], 0]);

            const densityMax = d3.max(density, point => point[1]);
            densityScale.domain([0, densityMax ? densityMax : 1]);

            return density;
        }

        private computeHistogramPlot(
            data: number[],
            histoScale: d3.ScaleLinear<number, number>
        ) {
            let thresholds = this.plot.valuesScale.ticks(40);
            if (this.plot.column.categories) {
                thresholds = d3.range(SpConst.CAT_RATIO * this.plot.column.categories.length)
                    .map(t => (t - 0.5) / SpConst.CAT_RATIO);
            }
            const bins = d3.histogram<number, number>()
                .domain(this.plot.valuesScale.domain() as [number, number])
                .thresholds(thresholds)(data);
            const binMax = d3.max(bins, bin => bin.length);
            histoScale.domain([0, binMax ? binMax : 1]);

            return bins;
        }

        distribScaleRange(range: number[]) {
            this.uncutDensityScale.range(range);
            this.uncutHistoScale.range(range);

            this.cutDensityScale.range(range);
            this.cutHistoScale.range(range);

            return this;
        }

        private static kde(kernel: (t: number) => number, thresholds: number[], data: ArrayLike<number>) {
            return thresholds.map(t => [t, d3.mean(data, d => kernel(t - d))]);
        }

        private static epanechnikov(bandwidth: number) {
            return (x1: number) => {
                const x = x1 / bandwidth;
                return (Math.abs(x) <= 1) ? 0.75 * (1 - x * x) / bandwidth :0;
            }
        }
    }
}