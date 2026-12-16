package network.awai.shell
import android.app.Activity
import android.content.Intent
import app.tauri.annotation.Command
import app.tauri.annotation.TauriPlugin
import app.tauri.plugin.Invoke
import app.tauri.plugin.JSObject
import app.tauri.plugin.Plugin

/**
 * Awai Shell host v1: opens a sibling Awai app on one of its objects through an explicit intent
 * (network.awai.intent.action.OPEN_OBJECT), and hands this app the object it was opened on.
 * Only the four Awai standard apps can be opened; no URL, path, install or network API.
 */
@TauriPlugin
class AwaiShellPlugin(private val owner: Activity): Plugin(owner) {
    companion object {
        const val ACTION_OPEN = "network.awai.intent.action.OPEN_OBJECT"
        const val EXTRA_TYPE = "network.awai.extra.OBJECT_TYPE"
        const val EXTRA_KEY = "network.awai.extra.PRIMARY_KEY"
        const val EXTRA_VIEW = "network.awai.extra.VIEW"
        const val EXTRA_FROM = "network.awai.extra.FROM"
        private val APPS = mapOf(
            "otegami" to "network.awai.otegami",
            "renrakusaki" to "network.awai.renrakusaki",
            "hozon" to "network.awai.hozon",
            "yotei" to "network.awai.yotei",
        )
        private val SAFE = Regex("^[A-Za-z0-9._:@-]{1,160}$")
        @Volatile private var pending: JSObject? = null

        /** Called by MainActivity for the launch intent and for onNewIntent. */
        fun capture(intent: Intent?) {
            if (intent?.action != ACTION_OPEN) return
            val type = intent.getStringExtra(EXTRA_TYPE) ?: return
            val key = intent.getStringExtra(EXTRA_KEY) ?: return
            val view = intent.getStringExtra(EXTRA_VIEW) ?: ""
            val from = intent.getStringExtra(EXTRA_FROM) ?: ""
            if (!SAFE.matches(type) || !SAFE.matches(key) || (view.isNotEmpty() && !SAFE.matches(view))) return
            pending = JSObject().put("objectType", type).put("primaryKey", key).put("view", view)
                .put("from", if (APPS.containsValue(from)) from else "")
        }
    }

    @Command fun openApp(invoke: Invoke) {
        try {
            val args = invoke.getArgs()
            val pkg = APPS[args.getString("app")] ?: return invoke.reject("refused")
            val type = args.getString("objectType"); val key = args.getString("primaryKey")
            val view = args.optString("view", "")
            require(SAFE.matches(type) && SAFE.matches(key) && (view.isEmpty() || SAFE.matches(view)))
            fun Intent.withTarget(): Intent = putExtra(EXTRA_TYPE, type).putExtra(EXTRA_KEY, key)
                .putExtra(EXTRA_VIEW, view).putExtra(EXTRA_FROM, owner.packageName)
                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            val explicit = Intent(ACTION_OPEN).setPackage(pkg).withTarget()
            val intent = if (owner.packageManager.resolveActivity(explicit, 0) != null) explicit
                else owner.packageManager.getLaunchIntentForPackage(pkg)?.withTarget()
            if (intent == null) return invoke.reject("not-installed")
            owner.startActivity(intent)
            invoke.resolve()
        } catch (e: Exception) { invoke.reject("refused") }
    }

    @Command fun launchTarget(invoke: Invoke) {
        val target = pending
        pending = null
        val out = JSObject()
        if (target != null) out.put("target", target)
        invoke.resolve(out)
    }
}
