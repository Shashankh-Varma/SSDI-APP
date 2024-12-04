import React from 'react';
import { Typography, Card, CardContent, CardMedia, List, ListItem, ListItemText, TextField, Button, IconButton, Snackbar, Alert } from '@mui/material';
import BookmarkBorderIcon from '@mui/icons-material/BookmarkBorder';
import axios from 'axios';
import './userPhotos.css';
import { withRouter } from 'react-router-dom';

class UserPhotos extends React.Component {
  constructor(props) {
    super(props);
    this.state = {
      photos: [],
      newComment: {},
      errorMessage: '',
      currentIndex: 0,
      snackbar: {
        open: false,
        message: '',
        severity: 'info',
      },
    };
    this.photoRefs = {};
    this._isMounted = false;
  }

  componentDidMount() {
    this._isMounted = true;
    this.loadPhotos();
  }

  componentDidUpdate(prevProps) {
    if (
      this.props.match.params.userId !== prevProps.match.params.userId ||
      this.props.location.search !== prevProps.location.search
    ) {
      this.loadPhotos();
    }
  }

  componentWillUnmount() {
    this._isMounted = false;
  }

  loadPhotos() {
    const userId = this.props.match.params.userId;
    const highlightPhotoId = new URLSearchParams(this.props.location.search).get('highlight');

    axios.get(`/photosOfUser/${userId}`)
      .then((response) => {
        if (this._isMounted) {
          const photos = response.data;

          if (photos.length === 0) {
            this.setState({
              photos: [],
              errorMessage: 'This user has not uploaded any photos yet.',
            });
            return;
          }

          const currentIndex = photos.findIndex((photo) => photo._id === highlightPhotoId);
          this.setState(
            {
              photos,
              currentIndex: currentIndex >= 0 ? currentIndex : 0,
              errorMessage: '',
            },
            () => {
              if (highlightPhotoId && this.photoRefs[highlightPhotoId]) {
                this.photoRefs[highlightPhotoId].scrollIntoView({ behavior: 'smooth', block: 'center' });
              }
            }
          );
        }
      })
      .catch((error) => {
        if (this._isMounted) {
          console.error('Error in loadPhotos:', error.response || error);
          this.setState({ errorMessage: 'No photos available.' });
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
          this.setState((prevState) => {
            const updatedPhotos = prevState.photos.map((photo) => {
              if (photo._id === photoId) {
                return { ...photo, comments: response.data };
              }
              return photo;
            });

            return {
              photos: updatedPhotos,
              newComment: { ...prevState.newComment, [photoId]: '' },
              errorMessage: '',
            };
          });
        }
      })
      .catch((error) => {
        if (this._isMounted) {
          console.error('Error adding comment:', error);
          this.setState({ errorMessage: 'Failed to add comment.' });
        }
      });
  }

  handleStep = (direction) => {
    this.setState((prevState) => {
      const newIndex = prevState.currentIndex + direction;
      const photoId = prevState.photos[newIndex]?._id;
      if (photoId) {
        this.props.history.push(`/photos/${this.props.match.params.userId}?highlight=${photoId}`);
      }
      return { currentIndex: newIndex };
    });
  };

  static copyPhotoUrl(photoFileName, setSnackbar) {
    const photoUrl = `${window.location.origin}/images/${photoFileName}`;
    navigator.clipboard.writeText(photoUrl)
      .then(() => {
        console.log("Photo URL copied to clipboard:", photoUrl);
        setSnackbar({
          open: true,
          message: 'Photo bookmarked successfully!',
          severity: 'success',
        });
      })
      .catch((err) => {
        console.error("Error copying URL:", err);
        setSnackbar({
          open: true,
          message: 'Failed to bookmark photo. Please try again.',
          severity: 'error',
        });
      });
  }
  
  

  static renderComments(comments) {
    if (!comments || comments.length === 0) {
      return <Typography>No comments available.</Typography>;
    }

    return comments.map((comment) => (
      <ListItem key={comment._id} className="comment-list-item">
        <ListItemText
          primary={(
            <>
              <strong>{new Date(comment.date_time).toLocaleString()}</strong> -{' '}
              {comment.user_id?.first_name || 'Unknown'} {comment.user_id?.last_name || ''}: {comment.comment}
            </>
          )}
        />
      </ListItem>
    ));
  }

  handleSnackbarClose = () => {
    this.setState({ snackbar: { ...this.state.snackbar, open: false } });
  };

  render() {
    const { photos, newComment, errorMessage, currentIndex, snackbar } = this.state;

    if (errorMessage) {
      return <Typography variant="h4" color="error">{errorMessage}</Typography>;
    }

    if (photos.length === 0) {
      return <Typography variant="body1">This user has not uploaded any photos yet.</Typography>;
    }

    const photo = photos[currentIndex];

    return photo ? (
      <div>
        <Typography variant="h4">User Photos</Typography>
        <Card
          key={photo._id}
          ref={(el) => { this.photoRefs[photo._id] = el; }}
          className="photo-card"
        >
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
            <IconButton
              onClick={() =>UserPhotos.copyPhotoUrl(photo.file_name, (snackbarData) => this.setState({ snackbar: snackbarData }))}
              color="primary"
            >
              <BookmarkBorderIcon />
            </IconButton>

            <Typography variant="caption">Click to bookmark this photo</Typography>
            <Typography variant="h6">Comments:</Typography>
            <List className="comment-list">
              {UserPhotos.renderComments(photo.comments)}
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
          <div className="stepper-controls">
            <Button
              onClick={() => this.handleStep(-1)}
              disabled={currentIndex === 0}
            >
              Previous
            </Button>
            <Button
              onClick={() => this.handleStep(1)}
              disabled={currentIndex === photos.length - 1}
            >
              Next
            </Button>
          </div>
        </Card>
        <Snackbar
          open={snackbar.open}
          autoHideDuration={6000}
          onClose={this.handleSnackbarClose}
        >
          <Alert onClose={this.handleSnackbarClose} severity={snackbar.severity}>
            {snackbar.message}
          </Alert>
        </Snackbar>
      </div>
    ) : (
      <Typography variant="body1">No photo available.</Typography>
    );
  }
}

export default withRouter(UserPhotos);
