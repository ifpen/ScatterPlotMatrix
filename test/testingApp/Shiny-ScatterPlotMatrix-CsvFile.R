library(shiny)
library(shinyjs)
# To unload 'scatterPlotMatrix' (only useful for development),
# use: `detach("package:scatterPlotMatrix", unload=TRUE)`
library(scatterPlotMatrix)

# load 'htmlwidgets' (useful for 'Save As Html" action)
library(htmlwidgets)

###############################
#  Define client user interface
###############################

ui <- fluidPage(
  useShinyjs(),  # Set up shinyjs
  # Populate with some widgets
  titlePanel("ScatterPlotMatrix - Data from file"),
  wellPanel(
    fluidRow(
      column(
        3,
        fileInput("csvFile", "Choose CSV File", accept = c(
          "text/csv",
          "text/comma-separated-values,text/plain",
          ".csv")
        )
      ),
      column(
        3,
        selectInput("mouseMode", "Mouse Interactions:", c("Tooltip" = "tooltip", "Filter" = "filter", "Zoom" = "zoom"))
      ),
      column(
        3,
        actionButton("downloadButton", "Download Widget")
      ),
      column(
        3,
        downloadButton("associatedDownloadButton", "Download Widget", style = "visibility: hidden;")
      )
    )
  ),
  scatterPlotMatrixOutput("scatterPlotMatrix", height = 960)
)

#####################
# Define server logic
#####################

server <- function(input, output, session) {

  csvData <- eventReactive(input$csvFile, {
      read.csv2(input$csvFile$datapath, header = TRUE, sep = ";")
  })

  dataForDownload <- NULL
  spmForDownload <- NULL

  # If 'csvFile' has been chosen ...
  output$scatterPlotMatrix <- renderScatterPlotMatrix({
    dataForDownload <<- csvData()
    scatterPlotMatrix(
      dataForDownload,
      controlWidgets = TRUE,
      cssRules = list(
        ".jitterZone" = "fill: pink"
      )
    )
  })

  observe({
    scatterPlotMatrix::changeMouseMode("scatterPlotMatrix", input$mouseMode)
  })

  # If 'downloadButton' has been clicked, send a 'getPlotConfig' message
  observeEvent(input$downloadButton, {
    print("observeEvent input$downloadButton")
      scatterPlotMatrix::getPlotConfig("scatterPlotMatrix", "ConfigForDownload")
  })

  # When the 'ConfigForDownload' reactive input is changed,
  # create a scatterPlotMatrix and save it by emulating a click on 'associatedDownloadButton'.
  observeEvent(input$ConfigForDownload, {
    print("observeEvent input$ConfigForDownload")
    spmForDownload <<- scatterPlotMatrix(
      data = dataForDownload,
      categorical = input$ConfigForDownload$categorical,
      inputColumns = input$ConfigForDownload$inputColumns,
      cutoffs = input$ConfigForDownload$cutoffs,
      keptColumns = input$ConfigForDownload$keptColumns,
      zAxisDim = input$ConfigForDownload$zAxisDim,
      distribType = as.numeric(input$ConfigForDownload$distribType),
      regressionType = as.numeric(input$ConfigForDownload$regressionType),
      corrPlotType = input$ConfigForDownload$corrPlotType,
      corrPlotCS = input$ConfigForDownload$corrPlotCS,
      rotateTitle = input$ConfigForDownload$rotateTitle,
      columnLabels = input$ConfigForDownload$columnLabels,
      continuousCS = input$ConfigForDownload$continuousCS,
      categoricalCS = input$ConfigForDownload$categoricalCS,
      mouseMode = input$ConfigForDownload$mouseMode,
      controlWidgets = NULL,
      cssRules = input$ConfigForDownload$cssRules,
      plotProperties = input$ConfigForDownload$plotProperties,
      slidersPosition = input$ConfigForDownload$slidersPosition
    )
    shinyjs::runjs("document.getElementById('associatedDownloadButton').click();")
  })

  # if a click on 'associatedDownloadButton' occured, save 'spmForDownload' widget (previously created)
  output$associatedDownloadButton <- downloadHandler(
    filename = function() {
      paste("scatterPlotMatrix-", Sys.Date(), ".html", sep = "")
    },
    content = function(tmpContentFile) {
      print("downloadHandler-saveWidget")
      htmlwidgets::saveWidget(spmForDownload, tmpContentFile)
    }
  )

}

##########################
# Create Shiny app objects
##########################
shinyApp(ui, server)
