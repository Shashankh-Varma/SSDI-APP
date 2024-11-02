import React from 'react';
import { Typography, Card, CardContent, CardMedia, List, ListItem, ListItemText, TextField, Button } from '@mui/material';
import axios from 'axios';
import './userPhotos.css';

class UserPhotos extends React.Component {
  constructor(props) {
    super(props);
    this.state = {
      photos: [],
      newComment: {}, // Stores comment text per photo
      errorMessage: '', // Stores error messages
    };
    this._isMounted = false; // Track component mounted state
  }

  componentDidMount() {
    this._isMounted = true;
    this.loadPhotos();
  }

  componentDidUpdate(prevProps) {
    if (this.props.match.params.userId !== prevProps.match.params.userId) {
      this.loadPhotos();
    }
  }

  componentWillUnmount() {
    this._isMounted = false;
  }

  loadPhotos() {
    const userId = this.props.match.params.userId;
    axios.get(`/photosOfUser/${userId}`)
      .then((response) => {
        if (this._isMounted) {
          this.setState({ photos: response.data });
        }
      })
      .catch((error) => {
        if (this._isMounted) {
          console.error('Error in loadPhotos:', error);
          this.setState({ errorMessage: 'Failed to load photos.' });
        }
      });
  }

  handleCommentChange(photoId, commentText) {
    this.setState((prevState) => ({
      newComment: {
        ...prevState.newComment,
        [photoId]: commentText,
      },
    }));
  }

  handleAddComment(photoId) {
    const commentText = this.state.newComment[photoId];
    if (!commentText) {
      this.setState({ errorMessage: 'Comment cannot be empty.' });
      return;
    }

    axios.post(`/commentsOfPhoto/${photoId}`, { comment: commentText })
      .then((response) => {
        if (this._isMounted) {
          this.setState((prevState) => ({
            photos: prevState.photos.map((photo) =>
              photo._id === photoId ? { ...photo, comments: response.data } : photo
            ),
            newComment: { ...prevState.newComment, [photoId]: '' },
            errorMessage: '',
          }));
        }
      })
      .catch((error) => {
        if (this._isMounted) {
          console.error('Error adding comment:', error);
          this.setState({ errorMessage: 'Failed to add comment.' });
        }
      });
  }

  render() {
    const { photos, newComment, errorMessage } = this.state;

    if (errorMessage) {
      return <Typography variant="h4" color="error">{errorMessage}</Typography>;
    }

    return (
      <div>
        <Typography variant="h4">User Photos</Typography>
        {photos.length === 0 ? (
          <Typography>No photos found for this user.</Typography>
        ) : (
          photos.map((photo) => (
            <Card key={photo._id} className="photo-card">
              <CardMedia
                component="img"
                height="300"
                image={`/images/${photo.file_name}`}
                alt="User Photo"
              />
              <CardContent>
                <Typography variant="body1">
                  <strong>Uploaded on:</strong> {new Date(photo.date_time).toLocaleString()}
                </Typography>
                <Typography variant="h6">Comments:</Typography>
                <List className="comment-list">
                  {photo.comments && photo.comments.length > 0 ? (
                    photo.comments.map((comment) => (
                      <ListItem key={comment._id} className="comment-list-item">
                        <ListItemText
                          primary={(
                            <>
                              <strong>{new Date(comment.date_time).toLocaleString()}</strong> -{' '}
                              {comment.user?.first_name || 'Unknown'} {comment.user?.last_name || ''}
                              : {comment.comment}
                            </>
                          )}
                        />
                      </ListItem>
                    ))
                  ) : (
                    <Typography>No comments available.</Typography>
                  )}
                </List>
                <TextField
                  label="Add a comment"
                  variant="outlined"
                  fullWidth
                  value={newComment[photo._id] || ''}
                  onChange={(e) => this.handleCommentChange(photo._id, e.target.value)}
                  margin="normal"
                  className="comment-input"
                />
                <Button
                  variant="contained"
                  color="primary"
                  onClick={() => this.handleAddComment(photo._id)}
                  className="comment-submit-button"
                >
                  Submit
                </Button>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    );
  }
}

export default UserPhotos;
