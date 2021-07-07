
# scatterPlotMatrix

![scatterPlotMatrix snapshot](./doc/snapshots/SPM.png)

`scatterPlotMatrix` is an R package providing an interactive scatter plot matrix, written in R and javascript and based on [d3.js](https://d3js.org/).


## Context

This `scatterPlotMatrix` R package was initially developped as part of the [Lagun](https://gitlab.com/drti/lagun) project conducted by Safran Tech and IFPEN, to improve speed and responsiveness of its existing scatter plot matrix (more information [here](./doc/spm-features.md)). 


## Install

- Requirements: R (>= 3.5.1) available from [CRAN](https://cran.r-project.org/), git
- Clone the current repository: `git clone https://gitlab.ifpen.fr/Optimisation/lagun-addons/scatter-plot-matrix.git`
- Install scatterPlotMatrix: `R -e "install.packages('scatterplotmatrix/htmlwidget/spm/', repos = NULL, type = 'source')"`

To generate `htmlwidget` files from source files, use gulp as follows:

``` sh
cd scatterplotmatrix
npm install
gulp buildScatterPlotMatrix
```

See [doc/devGuide.md](./doc/devGuide.md) for more information.

## List of contributors

- David Chazalviel (TECH'advantage, funded by IFPen)
- Benoit Lehman (TECH'advantage, funded by IFPen)