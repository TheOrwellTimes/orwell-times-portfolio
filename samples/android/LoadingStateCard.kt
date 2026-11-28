// Adapted source-only Compose illustration, not a native runnable app.
import androidx.compose.foundation.layout.Column
import androidx.compose.material3.Card
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable

sealed interface LoadingState {
    data object Loading : LoadingState
    data class Loaded(val summary: String) : LoadingState
    data class Partial(val summary: String) : LoadingState
    data object Unavailable : LoadingState
}

// State is supplied by the caller; recomposition does not launch detail requests.
@Composable
fun LoadingStateCard(state: LoadingState) {
    Card {
        Column {
            when (state) {
                LoadingState.Loading -> {
                    CircularProgressIndicator()
                    Text("Loading summary...")
                }
                is LoadingState.Loaded -> Text(state.summary)
                is LoadingState.Partial -> {
                    Text(state.summary)
                    Text("Coverage is incomplete.")
                }
                LoadingState.Unavailable -> Text("Summary unavailable. Missing data is not zero.")
            }
        }
    }
}
