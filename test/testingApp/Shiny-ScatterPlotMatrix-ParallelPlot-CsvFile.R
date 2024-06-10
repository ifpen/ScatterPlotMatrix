library(shiny)
library(shinyjs)
library(shinyWidgets)
# To unload 'scatterPlotMatrix' (only useful for development),
# use: `detach("package:scatterPlotMatrix", unload=TRUE)`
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
  titlePanel("ScatterPlotMatrix/ParallelPlot link - Data from file"),
  wellPanel(
    fluidRow(
      column(
        3,
        fileInput("csvFile", "Choose CSV File (with header & separator = ',' & decimal = '.')", accept = c(
          "text/csv",
          "text/comma-separated-values,text/plain",
          ".csv")
        )
      ),
      column(
        3,
        pickerInput(inputId = "categorical", label = "Categorical", choices = c(), multiple = TRUE)
      ),
      column(
        1,
        style = "margin-top: 25px;", 
        actionButton("plotButton", "Plot CSV data")
      ),
      column(
        1,
        style = "margin-top: 25px;", 
        actionButton("downloadSPMButton", "Download SMP")
      ),
      column(
        1,
        style = "margin-top: 25px;", 
        actionButton("downloadPPButton", "Download PP")
      ),
      column(
        1,
        downloadButton("associatedDownloadSPMButton", "Download SMP", style = "visibility: hidden;")
      ),
      column(
        1,
        downloadButton("associatedDownloadPPButton", "Download PP", style = "visibility: hidden;")
      )
    )
  ),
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

  csvData <- eventReactive(input$csvFile, {
      read.csv2(input$csvFile$datapath, header = TRUE, sep = ",")
  })

  widgetForDownload <- NULL

  observeEvent(csvData(), {
    req(csvData())
    choices <- colnames(csvData())
    selected <- names(Filter(function(col) length(levels(as.factor(col))) < 10, csvData()))
    updatePickerInput(session = session, inputId = "categorical", choices = choices, selected = selected)
  })

  plotData <- eventReactive(input$plotButton, {
    data <- as.data.frame(lapply(names(csvData()), function(colName) {
      if (colName %in% input$categorical) {
        return(as.factor(csvData()[[colName]])) 
      }
      else {
        return(csvData()[[colName]])
      }
    }))
    colnames(data) <- names(csvData())
    return(data)
  })

  output$scatterPlotMatrix1 <- renderScatterPlotMatrix({
    scatterPlotMatrix(
      plotData(),
      controlWidgets = TRUE,
      eventInputId = "spm1Event"
    )
  })

  output$parallelPlot2 <- renderParallelPlot({
    parallelPlot(
      plotData(),
      controlWidgets = TRUE,
      width = "100%",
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
    if (input$pp2Event$type == "hlRowEvent") {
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
        dimNames <- colnames(plotData())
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
            ppCutoffs[[xDim]] <- appendPPCutoff(ppCutoffs[[xDim]], xyCutoff[1], levels(plotData()[[which(dimNames == xDim)]]))
            ppCutoffs[[yDim]] <- appendPPCutoff(ppCutoffs[[yDim]], xyCutoff[2], levels(plotData()[[which(dimNames == yDim)]]))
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
        dimNames <- colnames(plotData())
        spmCutoffs <- vector()
        for (dimName in names(ppCutoffs)) {
          ppCutoff <- ppCutoffs[[dimName]]
          if (!is.null(ppCutoff)) {
            spCutoff <- list(xDim = dimName, yDim = dimName)
            if (is.factor(plotData()[[which(dimNames == dimName)]])) {
              categories <- as.list(levels(plotData()[[which(dimNames == dimName)]]))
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

  # If 'downloadPPButton' has been clicked, send a 'getPlotConfig' message
  observeEvent(input$downloadPPButton, {
    print("observeEvent input$downloadPPButton")
    parallelPlot::getPlotConfig("parallelPlot2", "PPConfigForDownload")
  })
  # When the 'PPConfigForDownload' reactive input is changed,
  # create a parallelPlot and save it by emulating a click on 'associatedDownloadPPButton'
  observeEvent(input$PPConfigForDownload, {
    print("observeEvent input$PPConfigForDownload")
    widgetForDownload <<- parallelPlot(
      data = plotData(),
      categorical = input$PPConfigForDownload$categorical,
      categoriesRep = input$PPConfigForDownload$categoriesRep,
      arrangeMethod = input$PPConfigForDownload$arrangeMethod,
      inputColumns = input$PPConfigForDownload$inputColumns,
      keptColumns = input$PPConfigForDownload$keptColumns,
      histoVisibility = input$PPConfigForDownload$histoVisibility,
      invertedAxes = input$PPConfigForDownload$invertedAxes,
      cutoffs = input$PPConfigForDownload$cutoffs,
      refRowIndex = input$PPConfigForDownload$refRowIndex,
      refColumnDim = input$PPConfigForDownload$refColumnDim,
      rotateTitle = input$PPConfigForDownload$rotateTitle,
      columnLabels = input$PPConfigForDownload$columnLabels,
      continuousCS = input$PPConfigForDownload$continuousCS,
      categoricalCS = input$PPConfigForDownload$categoricalCS,
      controlWidgets = NULL,
      cssRules = input$PPConfigForDownload$cssRules,
      sliderPosition = input$PPConfigForDownload$sliderPosition
    )
    shinyjs::runjs("document.getElementById('associatedDownloadPPButton').click();")
  })

  # if a click on 'associatedDownloadPPButton' occurred, save 'widgetForDownload' (previously created)
  output$associatedDownloadPPButton <- downloadHandler(
    filename = function() {
      paste("parallelPlot-", Sys.Date(), ".html", sep = "")
    },
    content = function(tmpContentFile) {
      print("downloadHandler-saveWidget")
      htmlwidgets::saveWidget(widgetForDownload, tmpContentFile)
    }
  )

  # If 'downloadSPMButton' has been clicked, send a 'getPlotConfig' message
  observeEvent(input$downloadSPMButton, {
    print("observeEvent input$downloadSPMButton")
      scatterPlotMatrix::getPlotConfig("scatterPlotMatrix1", "SMPConfigForDownload")
  })

  # When the 'SMPConfigForDownload' reactive input is changed,
  # create a scatterPlotMatrix and save it by emulating a click on 'associatedDownloadSPMButton'.
  observeEvent(input$SMPConfigForDownload, {
    print("observeEvent input$SMPConfigForDownload")
    widgetForDownload <<- scatterPlotMatrix(
      data = plotData(),
      categorical = input$SMPConfigForDownload$categorical,
      inputColumns = input$SMPConfigForDownload$inputColumns,
      cutoffs = input$SMPConfigForDownload$cutoffs,
      keptColumns = input$SMPConfigForDownload$keptColumns,
      zAxisDim = input$SMPConfigForDownload$zAxisDim,
      distribType = as.numeric(input$SMPConfigForDownload$distribType),
      regressionType = as.numeric(input$SMPConfigForDownload$regressionType),
      corrPlotType = input$SMPConfigForDownload$corrPlotType,
      corrPlotCS = input$SMPConfigForDownload$corrPlotCS,
      rotateTitle = input$SMPConfigForDownload$rotateTitle,
      columnLabels = input$SMPConfigForDownload$columnLabels,
      continuousCS = input$SMPConfigForDownload$continuousCS,
      categoricalCS = input$SMPConfigForDownload$categoricalCS,
      mouseMode = input$SMPConfigForDownload$mouseMode,
      controlWidgets = NULL,
      cssRules = input$SMPConfigForDownload$cssRules,
      plotProperties = input$SMPConfigForDownload$plotProperties,
      slidersPosition = input$SMPConfigForDownload$slidersPosition
    )
    shinyjs::runjs("document.getElementById('associatedDownloadSPMButton').click();")
  })

  # if a click on 'associatedDownloadSPMButton' occurred, save 'widgetForDownload' (previously created)
  output$associatedDownloadSPMButton <- downloadHandler(
    filename = function() {
      paste("scatterPlotMatrix-", Sys.Date(), ".html", sep = "")
    },
    content = function(tmpContentFile) {
      print("downloadHandler-saveWidget")
      htmlwidgets::saveWidget(widgetForDownload, tmpContentFile)
    }
  )

}

##########################
# Create Shiny app objects
##########################
shinyApp(ui, server)
