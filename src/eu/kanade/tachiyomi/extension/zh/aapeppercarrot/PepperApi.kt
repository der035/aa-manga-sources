package eu.kanade.tachiyomi.extension.zh.aapeppercarrot

import org.json.JSONArray

object PepperApi {
    const val BASE = "https://www.peppercarrot.com"
    const val INDEX = BASE + "/0_sources/episodes.json"
    const val TITLE = "小辣椒与萝卜头"
    const val NAME = "AA 开放漫画·小辣椒与萝卜头"
    const val AUTHOR = "David Revoy"

    private const val INDEX_PATH = "/0_sources/episodes.json"
    private const val MAX_PAGES = 200
    private val DIR_REGEX = Regex("^ep([0-9]{2,})_[A-Za-z0-9-]+$")

    data class Episode(val dir: String, val number: Int, val total: Int)

    fun parseEpisodes(json: String): List<Episode> = try {
        episodesFromJson(JSONArray(json))
    } catch (e: Exception) {
        emptyList()
    }

    private fun episodesFromJson(array: JSONArray): List<Episode> {
        val episodes = LinkedHashMap<Int, Episode>()
        for (i in 0 until array.length()) {
            val obj = array.optJSONObject(i) ?: continue
            val dir = obj.optString("name", "")
            if (!DIR_REGEX.matches(dir)) continue
            val languages = obj.optJSONArray("translated_languages") ?: continue
            if (!arrayContains(languages, "cn")) continue
            val total = obj.optInt("total_pages", -1)
            if (total <= 0 || total > MAX_PAGES) continue
            val number = DIR_REGEX.matchEntire(dir)!!.groupValues[1].toIntOrNull()
            if (number == null || number <= 0) continue
            episodes.putIfAbsent(number, Episode(dir, number, total))
        }
        return episodes.values.sortedByDescending { it.number }
    }

    private fun arrayContains(array: JSONArray, value: String): Boolean {
        for (i in 0 until array.length()) {
            if (array.optString(i) == value) return true
        }
        return false
    }

    private fun episodeUrl(episode: Episode, file: String): String =
        "$BASE/0_sources/${episode.dir}/low-res/cn_Pepper-and-Carrot_by-David-Revoy_E$file"

    fun coverUrl(episode: Episode): String = episodeUrl(episode, episode.number.pad2() + ".jpg")

    fun pageUrl(episode: Episode, page: Int): String {
        if (page < 0 || page > episode.total) throw IllegalArgumentException("Invalid page $page for episode ${episode.number}")
        return episodeUrl(episode, episode.number.pad2() + "P" + page.pad2() + ".jpg")
    }

    fun indexUrl(page: Int = 1, query: String = ""): String =
        "$INDEX?p=$page&q=${query.encodeQuery()}"

    fun episodeIndexUrl(dir: String): String {
        if (!DIR_REGEX.matches(dir)) throw IllegalArgumentException("Invalid episode dir: $dir")
        return "$INDEX?episode=$dir"
    }

    fun episodeDirFromUrl(url: String?): String? {
        if (url == null) return null
        val exact = INDEX_PATH to INDEX
        val base = when {
            url == exact.first || url.startsWith(exact.first + "?") -> exact.first
            url == exact.second || url.startsWith(exact.second + "?") -> exact.second
            else -> return null
        }
        val query = url.removePrefix(base).removePrefix("?")
        if (url == base) return null
        val dirs = query.split('&').mapNotNull { part ->
            val idx = part.indexOf('=')
            if (idx < 0) null
            else if (part.substring(0, idx) == "episode") part.substring(idx + 1) else null
        }
        if (dirs.size != 1) return null
        val dir = dirs.single()
        if (!DIR_REGEX.matches(dir)) return null
        return dir
    }

    fun matchesQuery(query: String): Boolean {
        val q = query.trim()
        if (q.isEmpty()) return true
        val fields = listOf(TITLE, "Pepper&Carrot", "Pepper and Carrot", AUTHOR)
        return fields.any { it.contains(q, ignoreCase = true) }
    }

    private fun Int.pad2(): String = toString().padStart(2, '0')

    private fun String.encodeQuery(): String = buildString {
        for (c in this@encodeQuery) {
            if (c.isLetterOrDigit() || c in "-_.~") append(c)
            else {
                for (b in c.toString().encodeToByteArray()) {
                    append('%')
                    append("%02X".format(b.toInt() and 0xFF))
                }
            }
        }
    }
}
