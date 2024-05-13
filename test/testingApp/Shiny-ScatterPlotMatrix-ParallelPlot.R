library(shiny)
library(shinyjs)
# To unload 'scatterPlotMatrix' (only useful for development),
# use: \code{detach("package:scatterPlotMatrix", unload=TRUE)}
library(scatterPlotMatrix)
library(parallelPlot)

# load 'htmlwidgets' (useful for 'Save As Html" action)
library(htmlwidgets)

###############################
#  Define client user interface
###############################

ui <- fluidPage(
  useShinyjs(),  # Set up shinyjs
  # Populate with some widgets
  titlePanel("ScatterPlotMatrix - ParallelPlot"),

  fluidRow(
    column(
      6,
      scatterPlotMatrixOutput("scatterPlotMatrix1", height = 700)
    ),
    column(
      6,
      parallelPlotOutput("parallelPlot2")
    )
  )
)

#####################
# Define server logic
#####################

server <- function(input, output, session) {

  output$scatterPlotMatrix1 <- renderScatterPlotMatrix({
    scatterPlotMatrix(
      iris,
      controlWidgets = TRUE,
      eventInputId = "spm1Event"
    )
  })

  output$parallelPlot2 <- renderParallelPlot({
    parallelPlot(
      iris,
      controlWidgets = TRUE,
      width = "100%",
      cssRules = list(
        "svg" = "background: white"
      ),
      eventInputId = "pp2Event",
    )
  })

  observeEvent(input$spm1Event, {
    if (input$spm1Event$type == "zAxisChange") {
      parallelPlot::setRefColumnDim("parallelPlot2", input$spm1Event$value)
    }
  })

  observeEvent(input$pp2Event, {
    req(input$pp2Event)
    if (input$pp2Event$type == "refColumnDimChange") {
      scatterPlotMatrix::setZAxis("scatterPlotMatrix1", input$pp2Event$value$refColumnDim)
    }
  })

  observeEvent(input$spm1Event, {
    if (input$spm1Event$type == "hlPointEvent") {
      parallelPlot::highlightRow("parallelPlot2", input$spm1Event$value$pointIndex)
    }
  })

  observeEvent(input$pp2Event, {
    req(input$pp2Event)
    if (input$pp2Event$type == "hlPointEvent") {
      scatterPlotMatrix::highlightPoint("scatterPlotMatrix1", input$pp2Event$value$rowIndex)
    }
  })

  appendPPCutoff <- function(ppCutoff, curCutoff, categories) {
    if (is.null(categories)) {
      return(append(ppCutoff, curCutoff))
    }
    else {
      keptCategories <- categories
      if (!is.null(curCutoff)) {
        sorted <- sort(unlist(curCutoff)) + 1
        if (ceiling(sorted[1]) <= floor(sorted[2])) {
          keptCategories <- categories[ceiling(sorted[1]):floor(sorted[2])]
        }
      }
      return(union(ppCutoff, list(keptCategories)))
    }
  }

  observeEvent(input$spm1Event, {
    req(input$spm1Event)
    if (input$spm1Event$type == "cutoffChange" && !input$spm1Event$value$adjusting) {
      spmCutoffs <- input$spm1Event$value$cutoffs
      ppCutoffs <- NULL
      if (!is.null(spmCutoffs)) {
        dimNames <- colnames(iris)
        ppCutoffs <- list()
        for (dimName in dimNames) {
          ppCutoffs[dimName] <- list(NULL)
        }
        for (i in seq_along(spmCutoffs)) {
          xDim <- spmCutoffs[[i]]$xDim
          if (!is.vector(ppCutoffs[[xDim]])) {
            ppCutoffs[[xDim]] <- vector()
          }

          yDim <- spmCutoffs[[i]]$yDim
          if (!is.vector(ppCutoffs[[yDim]])) {
            ppCutoffs[[yDim]] <- vector()
          }

          for (xyCutoff in spmCutoffs[[i]]$xyCutoffs) {
            ppCutoffs[[xDim]] <- appendPPCutoff(ppCutoffs[[xDim]], xyCutoff[1], levels(iris[[which(dimNames == xDim)]]))
            ppCutoffs[[yDim]] <- appendPPCutoff(ppCutoffs[[yDim]], xyCutoff[2], levels(iris[[which(dimNames == yDim)]]))
          }
        }
      }
      parallelPlot::setCutoffs("parallelPlot2", ppCutoffs)
    }
  })

  observeEvent(input$pp2Event, {
    req(input$pp2Event)
    if (input$pp2Event$type == "cutoffChange" && !input$pp2Event$value$adjusting) {
      ppCutoffs <- input$pp2Event$value$cutoffs

      updatedDim <- input$pp2Event$value$updatedDim
      if (ppCutoffs[updatedDim] == "NULL") {
        ppCutoffs[updatedDim] <- list(NULL)
      }

      spmCutoffs <- NULL
      if (is.list(ppCutoffs)) {
        dimNames <- colnames(iris)
        spmCutoffs <- vector()
        for (dimName in names(ppCutoffs)) {
          ppCutoff <- ppCutoffs[[dimName]]
          if (!is.null(ppCutoff)) {
            spCutoff <- list(xDim = dimName, yDim = dimName)
            if (is.factor(iris[[which(dimNames == dimName)]])) {
              categories <- as.list(levels(iris[[which(dimNames == dimName)]]))
              spCutoff$xyCutoffs <- sapply(ppCutoff, function(cat) {
                catIndex <- which(cat == categories)
                list(list(NULL, c(catIndex - 1 - 1 / 8, catIndex - 1 + 1 / 8)))
              })
            }
            else {
              xyCutoffs <- list()
              for (cutoff in ppCutoff) {
                xyCutoffs <- append(xyCutoffs, list(list(NULL, rev(cutoff))))
              }
              spCutoff$xyCutoffs <- xyCutoffs
            }
            spmCutoffs <- append(spmCutoffs, list(spCutoff))
          }
        }
      }
      scatterPlotMatrix::setCutoffs("scatterPlotMatrix1", spmCutoffs)
    }
  })

}

##########################
# Create Shiny app objects
##########################
shinyApp(ui, server)
