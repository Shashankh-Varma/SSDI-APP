import axios from 'axios';

/**
  * FetchModel - Fetch a model from the web server.
  *     url - string - The URL to issue the GET request.
  * Returns: a Promise that is filled
  * with the response of the GET request parsed
  * as a JSON object and returned in the property
  * named "data" of an object.
  * If the request has an error, the promise should be
  * rejected with an object containing the properties:
  *    status:  The HTTP response status
  *    statusText:  The statusText from the xhr request
  */
function fetchModel(url) {
  return axios.get(url)
    .then(response => {
      // Resolves with an object containing the data
      return { data: response.data };
    })
    .catch(error => {
      // Reject with an object containing the status and statusText
      if (error.response) {
        // Server responded with a status other than 2xx
        return Promise.reject({
          status: error.response.status,
          statusText: error.response.statusText
        });
      } else {
        // No response from the server or network error
        return Promise.reject({
          status: null,
          statusText: "Network Error"
        });
      }
    });
}

export default fetchModel;
