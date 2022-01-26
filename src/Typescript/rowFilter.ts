// eslint-disable-next-line no-unused-vars
namespace spm {
    export class RowFilter {
        xDim: string;

        yDim: string;

        xyCutoffs: XYCutoff[] | null = null;

        constructor(xDim: string, yDim: string) {
            this.xDim = xDim;
            this.yDim = yDim;
        }

        isKeptRow(row: Row) {
            return this.isKeptValue(row[this.xDim], row[this.yDim]);
        }

        isKeptValue(xValue: number, yValue: number) {
            if (this.xyCutoffs !== null) {
                let active: boolean = false;

                this.xyCutoffs.forEach(function(xyCutoff: XYCutoff) {
                    const xActive = xyCutoff[0] === null || xyCutoff[0][0] <= xValue && xValue <= xyCutoff[0][1];
                    const yActive = xyCutoff[1] === null || xyCutoff[1][0] <= yValue && yValue <= xyCutoff[1][1];
                    active = active || (xActive && yActive);
                });
                return active;
            }
            return true;
        }
    }
}