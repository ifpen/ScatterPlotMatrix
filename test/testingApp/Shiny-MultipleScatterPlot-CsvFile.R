library(shiny)
library(shinyjs)
# To unload 'multipleScatterPlot' (only useful for development),
# use: `detach("package:multipleScatterPlot", unload=TRUE)`
library(multipleScatterPlot)

# load 'htmlwidgets' (useful for 'Save As Html" action)
library(htmlwidgets)

###############################
#  Define client user interface
###############################

ui <- fluidPage(
  useShinyjs(),  # Set up shinyjs
  # Populate with some widgets
  titlePanel("MultiScatterPlot - Data from file"),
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
        2,
        style = "margin-top: 25px;", 
        actionButton("plotButton", "Plot CSV data")
      ),
      column(
        2,
        style = "margin-top: 25px;", 
        actionButton("downloadButton", "Download Widget")
      ),
      column(
        2,
        downloadButton("associatedDownloadButton", "Download Widget", style = "visibility: hidden;")
      )
    )
  ),
  multipleScatterPlotOutput("multipleScatterPlot", height = 800)
)

#####################
# Define server logic
#####################

server <- function(input, output, session) {

  csvData <- eventReactive(input$csvFile, {
      read.csv2(input$csvFile$datapath, header = TRUE, sep = ",")
  })

  dataForDownload <- NULL
  spmForDownload <- NULL

  observeEvent(csvData(), {
    req(csvData())
    choices <- colnames(csvData())
    selected <- names(Filter(function(col) length(levels(as.factor(col))) < 10, csvData()))
    updatePickerInput(session = session, inputId = "categorical", choices = choices, selected = selected)
  })

  # If 'csvFile' has been chosen ...
  output$multipleScatterPlot <- renderMultipleScatterPlot({
    input$plotButton
    isolate({
      data <- as.data.frame(lapply(names(csvData()), function(colName) {
      	if (colName %in% input$categorical) {
      	  return(as.factor(csvData()[[colName]])) 
      	}
      	else {
      	  return(csvData()[[colName]])
      	}
      }))
      colnames(data) <- names(csvData())
      dataForDownload <<- data

      multipleScatterPlot(
        data,
        controlWidgets = TRUE,
        cssRules = list(
          ".jitterZone" = "fill: pink"
        )
      )
    })
  })

  observe({
    multipleScatterPlot::changeMouseMode("multipleScatterPlot", input$mouseMode)
  })

  # If 'downloadButton' has been clicked, send a 'getPlotConfig' message
  observeEvent(input$downloadButton, {
    print("observeEvent input$downloadButton")
      multipleScatterPlot::getPlotConfig("multipleScatterPlot", "ConfigForDownload")
  })

  # When the 'ConfigForDownload' reactive input is changed,
  # create a multipleScatterPlot and save it by emulating a click on 'associatedDownloadButton'.
  observeEvent(input$ConfigForDownload, {
    print("observeEvent input$ConfigForDownload")
    spmForDownload <<- multipleScatterPlot(
      data = dataForDownload,
      categorical = input$ConfigForDownload$categorical,
      inputColumns = input$ConfigForDownload$inputColumns,
      cutoffs = input$ConfigForDownload$cutoffs,
      keptColumns = input$ConfigForDownload$keptColumns,
      xAxisDim = input$ConfigForDownload$xAxisDim,
      yAxisDim = input$ConfigForDownload$yAxisDim,
      zAxisDim = input$ConfigForDownload$zAxisDim,
      visiblePlots = input$ConfigForDownload$visiblePlots,
      distribType = as.numeric(input$ConfigForDownload$distribType),
      regressionType = as.numeric(input$ConfigForDownload$regressionType),
      columnLabels = input$ConfigForDownload$columnLabels,
      continuousCS = input$ConfigForDownload$continuousCS,
      categoricalCS = input$ConfigForDownload$categoricalCS,
      mouseMode = input$ConfigForDownload$mouseMode,
      legendVisibility = input$ConfigForDownload$legendVisibility,
      controlWidgets = NULL,
      cssRules = input$ConfigForDownload$cssRules,
      plotProperties = input$ConfigForDownload$plotProperties
    )
    shinyjs::runjs("document.getElementById('associatedDownloadButton').click();")
  })

  # if a click on 'associatedDownloadButton' occurred, save 'spmForDownload' widget (previously created)
  output$associatedDownloadButton <- downloadHandler(
    filename = function() {
      paste("multipleScatterPlot-", Sys.Date(), ".html", sep = "")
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
