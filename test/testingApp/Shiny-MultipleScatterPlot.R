library(shiny)
library(shinyjs)
# unload 'multipleScatterPlot' (only useful for development)
# detach("package:multipleScatterPlot", unload=TRUE)
library(multipleScatterPlot)

# load 'htmlwidgets' (useful for 'Save As Html" action)
library(htmlwidgets)

###############################
#  Define client user interface
###############################

ui <- fluidPage(
  useShinyjs(),  # Set up shinyjs
  # Populate with some widgets
  titlePanel("MultiScatterPlot"),
  wellPanel(
    fluidRow(
      column(
        2,
        numericInput("sampleSize", "Sample Size:", "1000")
      ),
      column(
        2,
        numericInput("columnCount", "Column Count:", "12")
      ),
      column(
        2,
        checkboxInput("columnLabelsCB", "Give labels to use in place of column names", FALSE)
      )
    ),
    fluidRow(
      column(
        2,
        selectInput("colSelect", "Available Columns:", choices = list("All" = 1, "Odd" = 2, "Even" = 3), selected = "All")
      ),
      column(
        2,
        selectInput("continuousCsSelect", "Continuous Color Scale:", choices = list("Viridis" = "Viridis", "Inferno" = "Inferno", "Magma" = "Magma", "Plasma" = "Plasma", "Warm" = "Warm", "Cool" = "Cool", "Rainbow" ="Rainbow", "CubehelixDefault" = "CubehelixDefault", "Blues" = "Blues", "Greens" = "Greens", "Greys" = "Greys", "Oranges" = "Oranges", "Purples" = "Purples", "Reds" = "Reds", "BuGn" = "BuGn", "BuPu" = "BuPu", "GnBu" = "GnBu", "OrRd" = "OrRd", "PuBuGn" = "PuBuGn", "PuBu" = "PuBu", "PuRd" = "PuRd", "RdBu" = "RdBu", "RdPu" = "RdPu", "YlGnBu" = "YlGnBu", "YlGn" = "YlGn", "YlOrBr" = "YlOrBr", "YlOrRd" = "YlOrRd"), selected = "Viridis")
      ),
      column(
        2,
        selectInput("categoricalCsSelect", "Categorical Color Scale:", choices = list("Category10" = "Category10", "Accent" = "Accent", "Dark2" = "Dark2", "Paired" = "Paired", "Set1" = "Set1"), selected = "Category10")
      )
    ),
    fluidRow(
      column(
        2,
        selectInput("inputColumnsSelect", "Input Columns:", choices = list("All" = 1, "Odd" = 2, "Even" = 3), selected = "All")
      ),
      column(
        2,
        selectInput("categoricalColumnsSelect", "Categorical Columns:", choices = list("1/3" = 3, "1/4" = 4), selected = "1/3")
      )
    )
  ),
  actionButton("buildAction", "Generate Sampling & Build Multiple Scatter Plot"),
  br(),
  br(),
  wellPanel(
    fluidRow(
      column(
        2,
        selectInput("distribType2", "Distribution Representation:", choices = list("Histogram" = 2, "Density Plot" = 1), selected = 2)
      ),
      column(
        2,
        checkboxInput("linearRegressionCB", "Linear Regression", FALSE)
      ),
      column(
        2,
        checkboxInput("loessCB", "Local Polynomial Regression", FALSE)
      ),
      column(
        2,
        selectInput("continuousCsSelect2", "Continuous Color Scale:", choices = list("Viridis" = "Viridis", "Inferno" = "Inferno", "Magma" = "Magma", "Plasma" = "Plasma", "Warm" = "Warm", "Cool" = "Cool", "Rainbow" ="Rainbow", "CubehelixDefault" = "CubehelixDefault", "Blues" = "Blues", "Greens" = "Greens", "Greys" = "Greys", "Oranges" = "Oranges", "Purples" = "Purples", "Reds" = "Reds", "BuGn" = "BuGn", "BuPu" = "BuPu", "GnBu" = "GnBu", "OrRd" = "OrRd", "PuBuGn" = "PuBuGn", "PuBu" = "PuBu", "PuRd" = "PuRd", "RdBu" = "RdBu", "RdPu" = "RdPu", "YlGnBu" = "YlGnBu", "YlGn" = "YlGn", "YlOrBr" = "YlOrBr", "YlOrRd" = "YlOrRd"), selected = "Viridis")
      ),
      column(
        2,
        selectInput("categoricalCsSelect2", "Categorical Color Scale:", choices = list("Category10" = "Category10", "Accent" = "Accent", "Dark2" = "Dark2", "Paired" = "Paired", "Set1" = "Set1"), selected = "Category10")
      )
    ),
    fluidRow(
      column(
        2,
        checkboxInput("legendVisibilityCB", "Display Legend", TRUE)
      ),
      column(
        2,
        selectInput("mouseMode", "Mouse Interactions:", c("Tooltip" = "tooltip", "Filter" = "filter", "Zoom" = "zoom"))
      ),
      column(
        2,
        actionButton("downloadButton", "Download Widget")
      ),
      column(
        2,
        downloadButton("associatedDownloadButton", "Download Widget", style = "visibility: hidden;")
      )
    ),
    fluidRow(
      column(
        2,
        tags$div(
          tags$label(class="control-label", "Toggle plots to display:"),
          tags$div(id = "visibilityPad")
        )
      ),
      column(
        2,
        tags$div(
          tags$label(class="control-label", "Select plots to customize:"),
          tags$div(id = "selectionPad")
        )
      ),
      column(
        2,
        selectInput("xAxisSelect", "X Axis:", character(0))
      ),
      column(
        2,
        selectInput("yAxisSelect", "Y Axis:", character(0))
      ),
      column(
        2,
        selectInput("zAxisSelect", "Z Axis:", character(0))
      ),
      column(
        2,
        checkboxInput("zAxisUsedCB", "Use Z Axis", FALSE)
      )
    )
  ),
  multipleScatterPlotOutput("multipleScatterPlot", height = 800)
)

#####################
# Define server logic
#####################

server <- function(input, output, session) {
  
  All <- function(names) {
    sapply(1:length(names), function(i) TRUE)
  }
  Odd <- function(names) {
    sapply(1:length(names), function(i) (i %% 2) == 1)
  }
  Even <- function(names) {
    sapply(1:length(names), function(i) i %% 2 == 0)
  }
  None <- function(names) {
    sapply(1:length(names), function(i) FALSE)
  }
  colSelectFnList <- c(All, Odd, Even)
  histoSelectFnList <- c(All, Odd, Even, None)
  inputColumnsSelectFnList <- c(All, Odd, Even)

  # Create Reactive expression which generates fake data based on 'input$buildAction' changes
  fakeData <- eventReactive(input$buildAction, {
    columnNames <- sapply(1:input$columnCount, function(i) paste("Col", i, sep = ""))
    columnLabels <- sapply(1:input$columnCount, function(i) paste("Long-name<br>for<br>column", i, sep = " "))
    categoricalColumnsRatio <- as.numeric(isolate(input$categoricalColumnsSelect))
    categorical <- sapply(1:input$columnCount, function(i) {
      if (i %% categoricalColumnsRatio == 1) {
        catId <- (i + categoricalColumnsRatio - 1) / categoricalColumnsRatio
        prefix <- paste("Cat", catId, "-", sep = "")
        return(paste(prefix, c(1:(catId * 2)), sep = ""))
      }
      return(NULL)
    })
    mat <- sapply(1:input$columnCount, function(i) {
      if (i %% categoricalColumnsRatio == 1) {
        return(sample(categorical[[i]], size = input$sampleSize, replace = T))
      }
      if (i %% 2 == 0) {
        return(10^(i %% 24) * rnorm(input$sampleSize, 35, 5))
      }
      return(10^-(i %% 24) * runif(input$sampleSize, -i, i))
    })

    toreturn <- {}
    toreturn$data <- data.frame(mat)
    names(toreturn$data) <- columnNames
    toreturn$categorical <- categorical
    toreturn$columnLabels <- columnLabels
    toreturn
  })

  # If 'buildAction' has been clicked ...
  output$multipleScatterPlot <- renderMultipleScatterPlot({
    args <- fakeData()
    dataForDownload <<- args$data
    dimNames <- colnames(args$data)

    inputColumnsIndex <- as.numeric(isolate(input$inputColumnsSelect))
    inputColumns <- as.logical(inputColumnsSelectFnList[[inputColumnsIndex]](dimNames))

    colFnIndex <- as.numeric(isolate(input$colSelect))
    keptColumns <- as.logical(colSelectFnList[[colFnIndex]](dimNames))

    multipleScatterPlot(
      data = args$data,
      controlWidgets = NULL,
      categorical = args$categorical,
      inputColumns = inputColumns,
      keptColumns = keptColumns,
      columnLabels = if (isolate(input$columnLabelsCB)) args$columnLabels else NULL,
      continuousCS = as.character(isolate(input$continuousCsSelect)),
      categoricalCS = as.character(isolate(input$categoricalCsSelect)),
      visibilityPadId = "visibilityPad",
      selectionPadId = "selectionPad",
      eventInputId = "myPlotEvent"
    )
  })

  observe({
    axisInit <<- TRUE
    choices = colnames(fakeData()$data)
    updateSelectInput(session, inputId = "xAxisSelect", choices = choices, selected = character(0))
    updateSelectInput(session, inputId = "yAxisSelect", choices = choices, selected = character(0))
    updateSelectInput(session, inputId = "zAxisSelect", choices = choices, selected = character(0))
    axisInit <<- FALSE
  })

  # If 'myPlotEvent' has been changed ...
  observeEvent(input$myPlotEvent, {
    if (axisInit == FALSE && !is.null(input$myPlotEvent) && input$myPlotEvent$type == "selectionChange") {
      eventValue = input$myPlotEvent$value
      if (length(eventValue) != 0) {
        selection = eventValue[[1]]
        choices = isolate(colnames(fakeData()$data))
        updateSelectInput(session, inputId = "xAxisSelect", choices = choices, selected = selection$xDim)
        updateSelectInput(session, inputId = "yAxisSelect", choices = choices, selected = selection$yDim) 
        updateCheckboxInput(session, "zAxisUsedCB", value = !is.null(selection$zDim))
        if (!is.null(selection$zDim)) {
          updateSelectInput(session, inputId = "zAxisSelect", choices = choices, selected = selection$zDim)
        }
      }
    }
  })

  # If 'distribType2' has been changed ...
  observeEvent(input$distribType2, {
    multipleScatterPlot::setDistribType("multipleScatterPlot", input$distribType2)
  })

  # If 'linearRegressionCB' or 'loessCB' have been changed ...
  observe({
    linearFlag <- ifelse(input$linearRegressionCB, 1, 0)    
    loessFlag <- ifelse(input$loessCB, 2, 0)    
    multipleScatterPlot::setRegressionType("multipleScatterPlot", linearFlag + loessFlag)
  })

  # If 'continuousCsSelect2' has been changed ...
  observeEvent(input$continuousCsSelect2, {
    multipleScatterPlot::setContinuousColorScale("multipleScatterPlot", input$continuousCsSelect2)
  })

  # If 'categoricalCsSelect2' has been changed ...
  observeEvent(input$categoricalCsSelect2, {
    multipleScatterPlot::setCategoricalColorScale("multipleScatterPlot", input$categoricalCsSelect2)
  })

  observe({
    multipleScatterPlot::changeMouseMode("multipleScatterPlot", input$mouseMode)
  })
  
  observe({
    multipleScatterPlot::changeLegendVisibility("multipleScatterPlot", input$legendVisibilityCB)
  })
  
  # If 'downloadButton' has been clicked, send a 'getPlotConfig' message 
  observeEvent(input$downloadButton, {
    multipleScatterPlot::getPlotConfig("multipleScatterPlot", "ConfigForDownload")
  })

  # When the 'ConfigForDownload' reactive input is changed, create a multipleScatterPlot and save it by emulating a click on 'associatedDownloadButton'
  observeEvent(input$ConfigForDownload, {
    mspForDownload <<- multipleScatterPlot(
      data = dataForDownload,
      controlWidgets = NULL,
      categorical= input$ConfigForDownload$categorical,
      inputColumns = input$ConfigForDownload$inputColumns,
      keptColumns = input$ConfigForDownload$keptColumns,
      columnLabels = input$ConfigForDownload$columnLabels,
      continuousCS = input$ConfigForDownload$continuousCS,
      categoricalCS = input$ConfigForDownload$categoricalCS
    )
    shinyjs::runjs("document.getElementById('associatedDownloadButton').click();")
  })

  # if a click on 'associatedDownloadButton' occured, save 'spmForDownload' widget (previously created)
  output$associatedDownloadButton <- downloadHandler(
    filename = function() {
      paste("multipleScatterPlot-", Sys.Date(), ".html", sep = "")
    },
    content = function(tmpContentFile) {
      saveWidget(mspForDownload, tmpContentFile)
    }
  )

  observeEvent(input$xAxisSelect, {
    if (axisInit == FALSE) {
      multipleScatterPlot::setXAxis("multipleScatterPlot", input$xAxisSelect)
    }
  })

  observeEvent(input$yAxisSelect, {
    if (axisInit == FALSE) {
      multipleScatterPlot::setYAxis("multipleScatterPlot", input$yAxisSelect)
    }
  })
  
  observeEvent(input$zAxisSelect, {
    if (axisInit == FALSE) {
      multipleScatterPlot::setZAxis("multipleScatterPlot", if (input$zAxisUsedCB) input$zAxisSelect else NULL)
    }
  })
  
  observeEvent(input$zAxisUsedCB, {
    multipleScatterPlot::setZAxis("multipleScatterPlot", if (input$zAxisUsedCB) input$zAxisSelect else NULL)
  })
  
}

##########################
# Create Shiny app objects
##########################
shinyApp(ui, server)
