// Tavily search API endpoint
export const TAVILY_SEARCH_URL = 'https://api.tavily.com/search';

// Maximum number of results returned by Tavily
export const TAVILY_MAX_RESULTS = 5;

// Minimum relevance score required to keep a Tavily result
// Results below this score are dropped
export const TAVILY_MIN_SCORE = 0.4;

// Maximum characters taken from each Tavily result content
// Limits how much data is sent to Gemini so the input token limit is not exceeded
export const TAVILY_MAX_CHARS_PER_RESULT = 1000;
