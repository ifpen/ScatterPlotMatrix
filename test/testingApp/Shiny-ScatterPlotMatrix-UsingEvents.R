library(shiny)
library(shinyjs)
# To unload 'scatterPlotMatrix' (only useful for development),
# use: \code{detach("package:scatterPlotMatrix", unload=TRUE)}
library(scatterPlotMatrix)

# load 'htmlwidgets' (useful for 'Save As Html" action)
library(htmlwidgets)

###############################
#  Define client user interface
###############################

ui <- fluidPage(
  useShinyjs(),  # Set up shinyjs
  # Populate with some widgets
  titlePanel("ScatterPlotMatrix - Using events"),

  fluidRow(
    column(
      6,
      scatterPlotMatrixOutput("scatterPlotMatrix1", height = 700)
    ),
    column(
      6,
      scatterPlotMatrixOutput("scatterPlotMatrix2", height = 700)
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

  output$scatterPlotMatrix2 <- renderScatterPlotMatrix({
    scatterPlotMatrix(
      iris,
      controlWidgets = TRUE,
      eventInputId = "spm2Event"
    )
  })

  observeEvent(input$spm1Event, {
    if (input$spm1Event$type == "zAxisChange") {
      scatterPlotMatrix::setZAxis("scatterPlotMatrix2", input$spm1Event$value)
    }
  })

  observeEvent(input$spm2Event, {
    req(input$spm2Event)
    if (input$spm2Event$type == "zAxisChange") {
      scatterPlotMatrix::setZAxis("scatterPlotMatrix1", input$spm2Event$value)
    }
  })

  observeEvent(input$spm1Event, {
    if (input$spm1Event$type == "hlPointEvent") {
      scatterPlotMatrix::highlightPoint("scatterPlotMatrix2", input$spm1Event$value$pointIndex)
    }
  })

  observeEvent(input$spm2Event, {
    req(input$spm2Event)
    if (input$spm2Event$type == "hlPointEvent") {
      scatterPlotMatrix::highlightPoint("scatterPlotMatrix1", input$spm2Event$value$pointIndex)
    }
  })

  observeEvent(input$spm1Event, {
    req(input$spm1Event)
    if (input$spm1Event$type == "cutoffChange" && !input$spm1Event$value$adjusting) {
      scatterPlotMatrix::setCutoffs("scatterPlotMatrix2", input$spm1Event$value$cutoffs)
    }
  })

  observeEvent(input$spm2Event, {
    req(input$spm2Event)
    if (input$spm2Event$type == "cutoffChange" && !input$spm2Event$value$adjusting) {
      scatterPlotMatrix::setCutoffs("scatterPlotMatrix1", input$spm2Event$value$cutoffs)
    }
  })

}

##########################
# Create Shiny app objects
##########################
shinyApp(ui, server)
