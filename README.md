
# scatterPlotMatrix

![scatterPlotMatrix snapshot](./doc/snapshots/SPM.png)

## Overview

`scatterPlotMatrix` is an R package providing an interactive scatter plot matrix, written in R and javascript, based on [htmlwidgets](https://github.com/ramnathv/htmlwidgets) and [d3.js](https://d3js.org/).

In a Shiny app, it can be updated programmatically and some actions can trigger reactions - see example [test/testingApp/Shiny-ScatterPlotMatrix-ParallelPlot-CsvFile.R](https://ifpen-gitlab.appcollaboratif.fr/detocs/scatterplotmatrix/-/blob/master/test/testingApp/Shiny-ScatterPlotMatrix-ParallelPlot-CsvFile.R) (deployed in [shinyapps.io](https://detocs.shinyapps.io/ScatterPlotMatrix-ParallelPlot-Link-DataFromFile/)).

For example, it can interact with a [parallelPlot](https://cran.r-project.org/package=parallelPlot).

![link scatterPlotMatrix-parallelPlot snapshot](./doc/snapshots/scatterPlotMatrix/linkPCP_SPM.gif)

## Context

This `scatterPlotMatrix` R package was initially developped as part of the [Lagun](https://gitlab.com/drti/lagun) project conducted by Safran Tech and IFPEN, to improve speed and responsiveness of its existing scatter plot matrix (more information [here](./doc/spm-features.md)). 

## Install

- Requirements: R (>= 3.5.1) available from [CRAN](https://cran.r-project.org/), git
- Clone the current repository: `git clone https://ifpen.gitlabfr.com/detocs/scatterplotmatrix.git`
- Install scatterPlotMatrix: `R -e "install.packages('scatterplotmatrix/htmlwidget/spm/', repos = NULL, type = 'source')"`

To generate `htmlwidget` files from source files:

``` sh
cd scatterplotmatrix
npm install
npm run build
```

See [doc/devGuide.md](./doc/devGuide.md) for more information.

## List of contributors

- David Chazalviel (TECH'advantage, funded by IFPen)
- Benoit Lehman (TECH'advantage, funded by IFPen)